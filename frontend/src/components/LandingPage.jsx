import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const steps = [
  ["STEP 01", "Upload a spreadsheet", "Choose a CSV from your store, CRM, or finance tool."],
  ["STEP 02", "Review automatic cleanup", "Dates, numeric fields, whitespace, and duplicates are detected."],
  ["STEP 03", "Download clean data", "Export a consistent CSV for your weekly workflow."],
];

function PreviewCard() {
  return (
    <div className="preview-card">
      <div className="preview-title-bar">
        <span className="preview-file">Weekly Orders.csv</span>
        <span className="tag tag-green">READY TO CLEAN</span>
      </div>
      <div className="preview-panels">
        <div className="panel panel-raw">
          <div className="panel-header"><span className="panel-title">Messy export</span></div>
          <table className="data-table raw-table">
            <thead><tr><th>Values</th><th>Detected issue</th></tr></thead>
            <tbody>
              <tr className="row-amber"><td>03/04/24</td><td>Mixed dates</td></tr>
              <tr className="row-amber"><td>$1,240 usd</td><td>Currency text</td></tr>
              <tr className="row-amber"><td>ca</td><td>Extra spaces</td></tr>
            </tbody>
          </table>
        </div>
        <svg className="preview-arrow" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 10h14M11 4l6 6-6 6" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="panel panel-clean">
          <div className="panel-header"><span className="panel-title">Cleaned &amp; ready</span></div>
          <div className="stat-grid">
            <div className="stat-card"><span className="stat-label">Dates</span><span className="stat-value">Normalized</span></div>
            <div className="stat-card"><span className="stat-label">Numbers</span><span className="stat-value">Detected</span></div>
            <div className="stat-card"><span className="stat-label">Duplicates</span><span className="stat-value">Removed</span></div>
          </div>
          <div className="weekly-summary">
            <span className="summary-label">Works with any column names</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const uploadFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setUploadError("Please choose a CSV file.");
      return;
    }

    setUploadError("");
    try {
      navigate("/cleaning", { state: { csv: await file.text(), fileName: file.name } });
    } catch (error) {
      setUploadError(`Could not read the CSV: ${error.message}`);
    }
  };

  const uploadCsv = (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    uploadFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    uploadFile(event.dataTransfer.files?.[0]);
  };

  return (
    <>
      <section
        className={`hero${isDragging ? " is-dragging" : ""}`}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
        }}
        onDrop={handleDrop}
      >
        <div className="hero-copy">
          <span className="eyebrow">MADE FOR YOUR MONDAY MORNING</span>
          <h1 className="hero-title">Stop fixing the same spreadsheet every week.</h1>
          <p className="hero-subtitle">
            Upload a messy CSV and get consistent dates, numbers, text, and rows in one click.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary" type="button" onClick={() => fileInput.current?.click()}>
              Upload Your CSV
            </button>
            <button className="btn btn-outline" type="button" onClick={() => navigate("/cleaning")}>
              Try Sample Weekly Orders
            </button>
          </div>
          <p className="drop-hint">Or drop a CSV anywhere in this area.</p>
          <p className="hero-note"><span>No setup calls</span><span>·</span><span>Your files stay yours</span></p>
        </div>
        <PreviewCard />
      </section>
      {uploadError && <p className="upload-error" role="alert">{uploadError}</p>}
      <input ref={fileInput} className="visually-hidden" type="file" accept=".csv,text/csv" onChange={uploadCsv} />
      <section className="how-it-works" id="how-it-works">
        <h2 className="section-title">A little setup. A lot less cleanup.</h2>
        <p className="section-subtitle">A simple workflow for your weekly data.</p>
        <div className="steps">
          {steps.map(([label, title, text]) => (
            <article className="step-card" key={label}>
              <span className="step-label">{label}</span>
              <h3 className="step-title">{title}</h3>
              <p className="step-text">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
