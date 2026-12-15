const API_BASE_URL = import.meta.env.PROD
  ? (import.meta.env.VITE_BACKEND_URL || "https://cleandata-production.up.railway.app").replace(/\/+$/, "")
  : "";

async function postJson(path, data, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal,
  });
  const responseText = await response.text();
  let body = null;

  if (responseText.trim()) {
    try {
      body = JSON.parse(responseText);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  if (!response.ok) {
    const detail = typeof body?.detail === "string" ? body.detail : "";
    throw new Error(detail || `Cleanup service returned HTTP ${response.status}.`);
  }
  if (!body || !Array.isArray(body.columns) || !Array.isArray(body.rows) || !body.stats) {
    throw new Error("Cleanup service returned an invalid response.");
  }
  return body;
}

export function getSample(rules, signal) {
  return postJson("/api/sample", { rules }, signal);
}

export function cleanDataset(data, signal) {
  return postJson("/api/clean", { ...data }, signal);
}

export function getHealthStatus(signal) {
  return postJson("/api/health", {}, signal);
}

export function toCsv(columns, rows) {
  const escape = (value) => {
    const text = value == null
      ? ""
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  return [
    columns.map(escape).join(","),
    ...rows.map((row) => columns.map((column) => escape(row[column])).join(",")),
  ].join("\r\n");
}
