const rulesList = [
  {
    key: "normalize_dates",
    title: "Normalize dates",
    text: "Detect date-like columns and use YYYY-MM-DD.",
  },
  {
    key: "normalize_numbers",
    title: "Normalize numbers",
    text: "Convert mostly numeric columns, including currency values.",
  },
  {
    key: "normalize_text",
    title: "Standardize text",
    text: "Trim extra spaces and normalize casing.",
  },
  {
    key: "deduplicate_rows",
    title: "Remove duplicates",
    text: "Drop exact duplicate rows and fully empty rows.",
  },
];

export default function RulesSidebar({ rules, onToggle, onSave, statusMessage }) {
  const enabled = Object.values(rules).filter(Boolean).length;

  return (
    <aside className="ws-rules">
      <div>
        <div className="ws-rules-title">
          <h2>Cleanup rules</h2>
          <span className="ws-pill">{enabled} ENABLED</span>
        </div>
        <p className="ws-muted">Detected from your uploaded columns.</p>
      </div>

      {rulesList.map((rule, index) => (
        <div className="ws-rule" key={rule.key}>
          <div className="ws-rule-top">
            <span className="ws-rule-num">{String(index + 1).padStart(2, "0")}</span>
            <span className="ws-rule-name">{rule.title}</span>
            <button
              type="button"
              role="switch"
              aria-checked={rules[rule.key]}
              aria-label={rule.title}
              className={`ws-switch${rules[rule.key] ? " is-on" : ""}`}
              onClick={() => onToggle(rule.key)}
            >
              <span />
            </button>
          </div>
          <p className="ws-rule-text">{rule.text}</p>
        </div>
      ))}

      <button type="button" className="ws-btn ws-btn-outline ws-save-recipe" onClick={onSave}>
        Save Recipe
      </button>
      <div className="ws-status">
        <span className="ws-muted">Recipe status</span>
        <span className="ws-ready">{statusMessage || "Ready to run"}</span>
      </div>
    </aside>
  );
}
