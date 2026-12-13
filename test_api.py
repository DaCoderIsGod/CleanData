import asyncio
from io import StringIO
import json
import unittest

from loguru import logger

from main import app


def call_api(path, body, content_type="application/json", client_host="test"):
    request_body = body.encode() if isinstance(body, str) else json.dumps(body).encode()
    messages = []
    sent = False

    async def receive():
        nonlocal sent
        if not sent:
            sent = True
            return {"type": "http.request", "body": request_body, "more_body": False}
        return {"type": "http.disconnect"}

    async def send(message):
        messages.append(message)

    scope = {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": path,
        "raw_path": path.encode(),
        "query_string": b"",
        "headers": [(b"content-type", content_type.encode())],
        "client": (client_host, 1234),
        "server": ("test", 80),
    }
    asyncio.run(app(scope, receive, send))
    status = next(message["status"] for message in messages if message["type"] == "http.response.start")
    response_body = b"".join(
        message.get("body", b"")
        for message in messages
        if message["type"] == "http.response.body"
    )
    return status, json.loads(response_body)


class ApiTests(unittest.TestCase):
    def test_sample_endpoint_returns_cleaned_schema_agnostic_shape(self):
        status, response = call_api("/api/sample", {"rules": {}})

        self.assertEqual(status, 200)
        self.assertEqual(set(response), {"columns", "rows", "stats"})
        self.assertEqual(response["stats"]["rows"], 11)
        self.assertEqual(response["stats"]["duplicates_removed"], 1)

    def test_clean_endpoint_accepts_general_csv_columns(self):
        csv_text = """record_code,free_text,quoted_value,observed_at,note
1001,"  HELLO   WORLD ","$1,200.00",01/02/2024,kept
1002,SECOND,₹500,2024-02-03,kept
1003,third,200 usd,Mar 4 2024,kept
1004,fourth,400,03/05/2024,kept
1005,fifth,600,June 7 2024,
1006,sixth,bad,not a date,kept
1001,"  HELLO   WORLD ","$1,200.00",01/02/2024,kept
,,,, 
"""
        status, response = call_api(
            "/api/clean",
            {"csv": csv_text, "rules": {}},
        )

        self.assertEqual(status, 200)
        self.assertEqual(response["columns"], ["record_code", "free_text", "quoted_value", "observed_at", "note"])
        self.assertEqual(response["stats"]["rows"], 6)
        self.assertEqual(response["stats"]["duplicates_removed"], 1)
        self.assertEqual(response["stats"]["numeric_column"], "record_code")
        self.assertEqual(response["stats"]["numeric_total"], 6021.0)
        self.assertEqual(response["rows"][0]["free_text"], "Hello World")
        self.assertEqual(response["rows"][0]["quoted_value"], 1200.0)
        self.assertEqual(response["rows"][0]["observed_at"], "2024-01-02")

    def test_api_requests_are_logged(self):
        output = StringIO()
        sink_id = logger.add(output, level="INFO")
        try:
            status, _ = call_api(
                "/api/sample",
                {"rules": {}},
                client_host="logging-test",
            )
        finally:
            logger.remove(sink_id)

        self.assertEqual(status, 200)
        self.assertIn("API request method=POST path=/api/sample status=200", output.getvalue())

    def test_clean_endpoint_is_rate_limited(self):
        body = {"rows": [{"value": "1"}]}
        responses = [
            call_api("/api/clean", body, client_host="rate-limit-test")[0]
            for _ in range(11)
        ]

        self.assertEqual(responses[:10], [200] * 10)
        self.assertEqual(responses[10], 429)


if __name__ == "__main__":
    unittest.main()
