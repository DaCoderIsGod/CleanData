import { useEffect, useState } from "react";

const pageSize = 10;

function displayValue(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function DataTable({
  columns,
  rows,
  inactiveColumns,
  activeColumnCount,
  onToggleColumn,
}) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const first = rows.length ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(page * pageSize, rows.length);

  useEffect(() => setPage(1), [rows]);

  return (
    <section className="ws-table-card">
      <div className="ws-table-head">
        <div className="ws-table-title">
          <h3>Cleaned rows</h3>
          <span className="ws-live">LIVE PREVIEW</span>
        </div>
        <span className="ws-muted">Showing {first}–{last} of {rows.length}</span>
      </div>
      <div className="ws-table-wrap">
        <table className="ws-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} className={inactiveColumns.includes(column) ? "ws-column-inactive" : ""}>
                  <div className="ws-column-header">
                    <span>{column}</span>
                    <button
                      type="button"
                      className="ws-column-action"
                      aria-label={inactiveColumns.includes(column) ? `Bring back ${column} column` : `Exclude ${column} column`}
                      title={
                        inactiveColumns.includes(column)
                          ? `Bring back ${column} column`
                          : activeColumnCount === 1
                            ? "Keep at least one column included"
                            : `Exclude ${column} from the download`
                      }
                      disabled={!inactiveColumns.includes(column) && activeColumnCount === 1}
                      onClick={() => onToggleColumn(column)}
                    >
                      {inactiveColumns.includes(column) ? "Restore" : "×"}
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(first - 1, last).map((row, index) => (
              <tr key={`${page}-${index}`}>
                {columns.map((column) => (
                  <td
                    key={column}
                    className={inactiveColumns.includes(column) ? "ws-column-inactive" : ""}
                  >
                    {displayValue(row[column])}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="ws-empty" colSpan={Math.max(columns.length, 1)}>No rows to display.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="ws-pager">
        <span className="ws-muted">{first}–{last} of {rows.length} rows</span>
        <div className="ws-pages" aria-label="Table pagination">
          <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>‹</button>
          <span className="ws-page-number">{page} / {pageCount}</span>
          <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>›</button>
        </div>
      </div>
    </section>
  );
}
