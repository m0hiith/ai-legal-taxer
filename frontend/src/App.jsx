import { useEffect, useState } from "react";
import { listDocuments, deleteDocument, generateChecklist, analyzeRisks } from "./lib/api.js";
import UploadPanel from "./components/UploadPanel.jsx";
import ChatPanel from "./components/ChatPanel.jsx";
import SectionsPanel from "./components/SectionsPanel.jsx";
import GeneratePanel from "./components/GeneratePanel.jsx";
import ComparePanel from "./components/ComparePanel.jsx";

const TABS = [
  { id: "chat", label: "💬 Ask" },
  { id: "sections", label: "📑 Sections" },
  { id: "checklist", label: "✅ Checklist" },
  { id: "risks", label: "⚠️ Risks" },
  { id: "compare", label: "🔀 Compare" },
];

export default function App() {
  const [docs, setDocs] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [tab, setTab] = useState("chat");

  useEffect(() => {
    listDocuments()
      .then((d) => {
        setDocs(d);
        if (d.length) setActiveId(d[0].id);
      })
      .catch(() => {});
  }, []);

  const activeDoc = docs.find((d) => d.id === activeId) || null;

  function onUploaded(doc) {
    setDocs((d) => [...d, doc]);
    setActiveId(doc.id);
  }

  async function onDelete(id) {
    await deleteDocument(id);
    setDocs((d) => d.filter((x) => x.id !== id));
    if (activeId === id) setActiveId(null);
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      {/* Persistent disclaimer banner */}
      <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
        ⚖️ Research support only — this tool helps you research documents. It is{" "}
        <strong>not</strong> a final legal or tax opinion. Consult a qualified professional before
        acting.
      </div>

      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">
            AI Legal / Tax Research Assistant
          </h1>
          <p className="text-xs text-slate-400">
            RAG-based document research · powered by the Google Gemini API
          </p>
        </div>
        {activeDoc && (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            {activeDoc.name} · {activeDoc.chunkCount} chunks
          </span>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside className="flex w-72 shrink-0 flex-col gap-4 overflow-y-auto border-r border-slate-200 bg-white p-4">
          <UploadPanel onUploaded={onUploaded} />
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Documents ({docs.length})
            </p>
            <ul className="space-y-1">
              {docs.map((d) => (
                <li
                  key={d.id}
                  className={`group flex items-center justify-between rounded-lg px-2 py-1.5 text-sm ${
                    d.id === activeId ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <button onClick={() => setActiveId(d.id)} className="min-w-0 flex-1 truncate text-left">
                    📄 {d.name}
                  </button>
                  <button
                    onClick={() => onDelete(d.id)}
                    title="Remove document"
                    className="ml-1 hidden text-slate-300 hover:text-red-500 group-hover:block"
                  >
                    ✕
                  </button>
                </li>
              ))}
              {docs.length === 0 && (
                <li className="text-xs text-slate-400">
                  No documents yet. Upload a contract, statute, tax circular, or audit report to
                  begin. (Documents are stored in memory only.)
                </li>
              )}
            </ul>
          </div>
        </aside>

        {/* Main panel */}
        <main className="flex min-w-0 flex-1 flex-col p-5">
          <nav className="mb-4 flex gap-1 rounded-lg bg-slate-200/60 p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  tab === t.id ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="min-h-0 flex-1">
            {tab === "compare" ? (
              <ComparePanel docs={docs} />
            ) : !activeDoc ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Upload or select a document to get started.
              </div>
            ) : tab === "chat" ? (
              <ChatPanel doc={activeDoc} />
            ) : tab === "sections" ? (
              <SectionsPanel doc={activeDoc} />
            ) : tab === "checklist" ? (
              <GeneratePanel
                doc={activeDoc}
                title="Compliance checklist"
                description="Actionable obligations and requirements extracted from the document, with citations."
                buttonLabel="Generate checklist"
                filename="compliance-checklist"
                run={generateChecklist}
              />
            ) : (
              <GeneratePanel
                doc={activeDoc}
                title="Risk flags & assumptions"
                description="Ambiguous clauses, potential risks, and assumptions the model made while reading."
                buttonLabel="Analyze risks"
                filename="risk-analysis"
                run={analyzeRisks}
              />
            )}
          </div>
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-1.5 text-center text-[11px] text-slate-400">
        Answers are generated from your uploaded documents via the Gemini API and may contain
        errors. This is research support, not a final legal or tax opinion.
      </footer>
    </div>
  );
}
