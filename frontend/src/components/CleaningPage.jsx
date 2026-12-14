import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cleanDataset, getSample, toCsv } from "../api/cleanApi";
import DataTable from "./DataTable";
import RulesSidebar from "./RulesSidebar";

const initialRules = {
  normalize_dates: true,
  normalize_numbers: true,
  normalize_text: true,
  deduplicate_rows: true,
};

function statLabel(key) {
  return key
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statValue(key, value) {
  if (value == null || value === "") return "—";
  if (typeof value !== "number") return value;
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: key === "numeric_total" ? 2 : 0,
  }).format(value);
}

export default function CleaningPage() {
  const location = useLocation();
  const csv = location.state?.csv;
  const fileName = location.state?.fileName || "Weekly Orders.csv";
  const [rules, setRules] = useState(initialRules);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [inactiveColumns, setInactiveColumns] = useState([]);

  useEffect(() => {
    setInactiveColumns([]);
  }, [csv, fileName]);

  useEffect(() => {
    const controller = new AbortController();
    const request =
      typeof csv === "string"
        ? cleanDataset({ csv, rules }, controller.signal)
        : getSample(rules, controller.signal);

    setLoading(true);
    setError("");
    request
      .then(setResult)
      .catch((cause) => {
        if (cause.name === "AbortError") return;
        setError(
          cause instanceof TypeError
            ? "Could not reach the cleanup API. Start the FastAPI backend on port 8000 and retry."
            : cause.message,
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [csv, rules, retryCount]);

  const saveRecipe = () => {
    try {
      localStorage.setItem(
        "cleandata-recipe",
        JSON.stringify({
          name: fileName,
          rules,
          savedAt: new Date().toISOString(),
        }),
      );
      setStatusMessage("Recipe saved on this device.");
    } catch (cause) {
      setStatusMessage(`Could not save recipe: ${cause.message}`);
    }
  };

  const toggleRule = (key) => {
    setStatusMessage("");
    setRules((current) => ({ ...current, [key]: !current[key] }));
  };

  const allColumns = result?.columns || [];
  const columns = useMemo(
    () => allColumns.filter((column) => !inactiveColumns.includes(column)),
    [allColumns, inactiveColumns],
  );
  const rows = useMemo(
    () =>
      result?.rows.map((row) =>
        Object.fromEntries(columns.map((column) => [column, row[column]])),
      ) || [],
    [result, columns],
  );
  const stats = useMemo(() => {
    if (!result) return {};
    const current = { ...result.stats };
    current.nulls_cleaned = rows.reduce(
      (count, row) =>
        count + columns.filter((column) => row[column] == null).length,
      0,
    );
    if (!current.numeric_column || !columns.includes(current.numeric_column)) {
      const numericColumn = columns.find((column) =>
        rows.some(
          (row) =>
            typeof row[column] === "number" && Number.isFinite(row[column]),
        ),
      );
      current.numeric_column = numericColumn || null;
      current.numeric_total = numericColumn
        ? rows.reduce(
            (total, row) =>
              total +
              (Number.isFinite(row[numericColumn]) ? row[numericColumn] : 0),
            0,
          )
        : null;
    }
    return current;
  }, [result, columns, rows]);

  const toggleColumn = (column) => {
    setInactiveColumns((current) => {
      if (current.includes(column))
        return current.filter((name) => name !== column);
      if (allColumns.filter((name) => !current.includes(name)).length <= 1)
        return current;
      return [...current, column];
    });
  };

  const downloadCsv = () => {
    if (!result) return;
    const blob = new Blob([toCsv(columns, rows)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cleaned_${fileName.replace(/\.csv$/i, "")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const recipeStatus = loading
    ? "Cleaning data…"
    : error
      ? "Needs attention"
      : statusMessage || "Ready to run";

  return (
    <div className="ws">
      <header className="ws-header">
        <div className="ws-header-left">
          <Link className="ws-brand" to="/">
            <span className="ws-brand-mark">C</span>
            <span className="ws-brand-name">ClearSheet</span>
          </Link>
          <span className="ws-divider" />
          <span className="ws-recipe">
            <span className="ws-dot" />
            Cleanup Recipe
          </span>
          <span className="ws-active">ACTIVE</span>
        </div>
        <div className="ws-header-right">
          <button
            type="button"
            className="ws-btn ws-btn-primary"
            onClick={downloadCsv}
            disabled={!result}
          >
            <span className="ws-btn-icon">↓</span>
            Download Clean CSV
          </button>
        </div>
      </header>

      <div className="ws-body">
        <RulesSidebar
          rules={rules}
          onToggle={toggleRule}
          onSave={saveRecipe}
          statusMessage={recipeStatus}
        />
        <main className="ws-main">
          <div className="ws-main-head">
            <div>
              <h1>Cleaning Page</h1>
              <p className="ws-muted">
                Review cleaned data and remove columns before download.
              </p>
            </div>
            <span className="ws-file">▤ {fileName}</span>
          </div>

          {error && (
            <div className="ws-error" role="alert">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Retry
              </button>
            </div>
          )}

          <div className="ws-kpis">
            {Object.entries(stats).map(([key, value]) => (
              <div className="ws-kpi" key={key}>
                <div className="ws-kpi-top">
                  <span className="ws-kpi-label">{statLabel(key)}</span>
                  <span className="ws-kpi-icon">
                    {key === "duplicates_removed" ? "✓" : "↗"}
                  </span>
                </div>
                <div className="ws-kpi-bottom">
                  <span className="ws-kpi-value">{statValue(key, value)}</span>
                  {key === "numeric_total" && stats.numeric_column && (
                    <span className="ws-kpi-note">
                      Column: {stats.numeric_column}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {loading && Object.keys(stats).length === 0 && (
              <div className="ws-kpi ws-kpi-loading">Detecting columns…</div>
            )}
          </div>

          <DataTable
            columns={allColumns}
            rows={result?.rows || []}
            inactiveColumns={inactiveColumns}
            activeColumnCount={columns.length}
            onToggleColumn={toggleColumn}
          />
        </main>
      </div>
    </div>
  );
}
