import { useState } from "react";
import { compareDocuments } from "../lib/api.js";
import Markdown from "./Markdown.jsx";
import Spinner from "./Spinner.jsx";
import ExportButtons from "./ExportButtons.jsx";

export default function ComparePanel({ docs }) {
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function compare() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const { answer } = await compareDocuments(idA, idB);
      setResult(answer);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const selectCls =
    "flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  if (docs.length < 2) {
    return (
      <p className="text-sm text-slate-400">
        Upload at least two documents (e.g. an old and a new version) to compare provisions.
      </p>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <select value={idA} onChange={(e) => setIdA(e.target.value)} className={selectCls}>
          <option value="">Old version…</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id} disabled={d.id === idB}>
              {d.name}
            </option>
          ))}
        </select>
        <span className="text-slate-400">→</span>
        <select value={idB} onChange={(e) => setIdB(e.target.value)} className={selectCls}>
          <option value="">New version…</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id} disabled={d.id === idA}>
              {d.name}
            </option>
          ))}
        </select>
        <button
          onClick={compare}
          disabled={busy || !idA || !idB}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          Compare
        </button>
        <ExportButtons filename="document-comparison" content={result} />
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        {busy && <Spinner label="Comparing provisions…" />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {result && (
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <Markdown text={result} />
          </div>
        )}
      </div>
    </div>
  );
}
