import { useState, useEffect } from "react";
import Markdown from "./Markdown.jsx";
import Spinner from "./Spinner.jsx";
import ExportButtons from "./ExportButtons.jsx";

/**
 * Shared one-shot generation panel used for Checklist and Risk analysis:
 * a generate button, the rendered result, and export buttons.
 */
export default function GeneratePanel({ doc, title, description, buttonLabel, filename, run }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setResult(null);
    setError(null);
  }, [doc.id]);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const { answer } = await run(doc.id);
      setResult(answer);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButtons filename={filename} content={result} />
          <button
            onClick={generate}
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {result ? "Regenerate" : buttonLabel}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        {busy && <Spinner label="Analyzing document…" />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {result && (
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <Markdown text={result} />
          </div>
        )}
        {!busy && !result && !error && (
          <p className="text-sm text-slate-400">
            Click "{buttonLabel}" to analyze <span className="font-medium">{doc.name}</span>.
          </p>
        )}
      </div>
    </div>
  );
}
