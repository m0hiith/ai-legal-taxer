import { useState, useRef, useEffect } from "react";
import { askQuestion } from "../lib/api.js";
import Markdown from "./Markdown.jsx";
import Spinner from "./Spinner.jsx";
import ExportButtons from "./ExportButtons.jsx";

export default function ChatPanel({ doc }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => setMessages([]), [doc.id]);

  async function send() {
    const question = input.trim();
    if (!question || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: question }]);
    setBusy(true);
    try {
      const { answer, sources } = await askQuestion(doc.id, question);
      setMessages((m) => [...m, { role: "assistant", text: answer, sources }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "error", text: e.message }]);
    } finally {
      setBusy(false);
    }
  }

  const transcript = messages
    .map((m) => (m.role === "user" ? `**Q:** ${m.text}` : `**A:**\n\n${m.text}`))
    .join("\n\n---\n\n");

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <p className="text-sm text-slate-500">
          Ask questions about <span className="font-medium text-slate-700">{doc.name}</span>. Every
          answer cites its source section/page.
        </p>
        {messages.length > 0 && <ExportButtons filename="chat-transcript" content={transcript} />}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        {messages.length === 0 && (
          <div className="rounded-lg bg-slate-100 p-4 text-sm text-slate-500">
            Try: <em>"What are the payment terms?"</em> · <em>"What records must be kept and for how
            long?"</em> · <em>"How can this agreement be terminated?"</em>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div
              className={
                m.role === "user"
                  ? "max-w-[80%] rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2 text-sm text-white"
                  : m.role === "error"
                    ? "rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
                    : "max-w-[95%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 shadow-sm"
              }
            >
              {m.role === "assistant" ? <Markdown text={m.text} /> : m.text}
              {m.sources && (
                <details className="mt-2 border-t border-slate-100 pt-2">
                  <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-slate-600">
                    Retrieved sources ({m.sources.length})
                  </summary>
                  <ul className="mt-1 space-y-1">
                    {m.sources.map((s, j) => (
                      <li key={j} className="text-xs text-slate-500">
                        <span className="font-medium text-slate-600">
                          {s.section}
                          {s.pageStart != null && `, p.${s.pageStart}`}
                        </span>{" "}
                        (similarity {s.score}) — {s.preview}…
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        ))}
        {busy && <Spinner label="Retrieving & generating…" />}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 border-t border-slate-200 pt-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask about this document…"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <button
          onClick={send}
          disabled={busy || !input.trim()}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          Ask
        </button>
      </div>
    </div>
  );
}
