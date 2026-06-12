import { useState } from "react";
import { summarizeSection } from "../lib/api.js";
import Markdown from "./Markdown.jsx";
import Spinner from "./Spinner.jsx";
import ExportButtons from "./ExportButtons.jsx";

export default function SectionsPanel({ doc }) {
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function explain(section) {
    setSelected(section);
    setResult(null);
    setError(null);
    setBusy(true);
    try {
      const { answer } = await summarizeSection(doc.id, section);
      setResult(answer);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full gap-4">
      <div className="w-64 shrink-0 overflow-y-auto rounded-lg border border-slate-200 bg-white">
        <p className="border-b border-slate-200 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Detected sections ({doc.sections.length})
        </p>
        {doc.sections.length === 0 && (
          <p className="p-3 text-xs text-slate-400">No headings detected in this document.</p>
        )}
        <ul>
          {doc.sections.map((s) => (
            <li key={s.name}>
              <button
                onClick={() => explain(s.name)}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-indigo-50 ${
                  selected === s.name ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600"
                }`}
              >
                {s.name}
                {s.page != null && <span className="ml-1 text-xs text-slate-400">p.{s.page}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4">
        {!selected && (
          <p className="text-sm text-slate-400">
            Pick a section on the left to get a plain-language explanation.
          </p>
        )}
        {busy && <Spinner label={`Explaining "${selected}"…`} />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {result && (
          <>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">{selected}</h2>
              <ExportButtons filename="section-summary" content={result} />
            </div>
            <Markdown text={result} />
          </>
        )}
      </div>
    </div>
  );
}
