import json
from time import perf_counter
from typing import Any
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel, Field, ValidationError
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
import os
from cleaner import clean_csv, clean_rows
from sample_data import SAMPLE_ROWS



load_dotenv()


app = FastAPI(title="CleanData API")
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://clearsheet-web.vercel.app",
        os.getenv("FRONTEND_URL", "https://clearsheet-web.vercel.app"),
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_api_requests(request: Request, call_next):
    started_at = perf_counter()
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        logger.info(
            "API request method={} path={} status={} duration_ms={:.1f}",
            request.method,
            request.url.path,
            response.status_code,
            (perf_counter() - started_at) * 1000,
        )
    return response


class CleaningRules(BaseModel):
    normalize_dates: bool = True
    normalize_numbers: bool = True
    normalize_text: bool = True
    deduplicate_rows: bool = True


class SampleRequest(BaseModel):
    rules: CleaningRules = Field(default_factory=CleaningRules)


class CleaningRequest(BaseModel):
    rows: list[dict[str, Any]] | None = None
    csv: str | None = None
    rules: CleaningRules = Field(default_factory=CleaningRules)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}

@app.get("/api/sample")
@limiter.limit("30/minute")
def get_sample(request: Request) -> dict[str, Any]:
    return clean_rows(SAMPLE_ROWS)


@app.post("/api/sample")
@limiter.limit("30/minute")
def clean_sample(payload: SampleRequest, request: Request) -> dict[str, Any]:
    return clean_rows(SAMPLE_ROWS, payload.rules.model_dump())


@app.post("/api/clean")
@limiter.limit("10/minute")
async def clean_endpoint(request: Request) -> dict[str, Any]:
    if request.headers.get("content-type", "").startswith("text/csv"):
        try:
            csv_text = (await request.body()).decode("utf-8-sig")
            return clean_csv(csv_text)
        except UnicodeDecodeError as error:
            raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded.") from error
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error)) from error

    try:
        body = await request.json()
        payload = CleaningRequest(rows=body) if isinstance(body, list) else CleaningRequest.model_validate(body)
    except (json.JSONDecodeError, UnicodeDecodeError) as error:
        raise HTTPException(status_code=400, detail="Request body must be valid JSON.") from error
    except ValidationError as error:
        raise HTTPException(status_code=422, detail=error.errors(include_context=False)) from error

    rules = payload.rules.model_dump()
    if payload.csv is not None:
        try:
            return clean_csv(payload.csv, rules)
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error)) from error
    if payload.rows is not None:
        return clean_rows(payload.rows, rules)
    raise HTTPException(status_code=422, detail="Send CSV text or a list of JSON rows.")
