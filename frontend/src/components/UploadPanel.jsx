import { useRef, useState } from "react";
import { uploadDocument } from "../lib/api.js";
import Spinner from "./Spinner.jsx";

export default function UploadPanel({ onUploaded }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleFiles(files) {
    setError(null);
    setBusy(true);
    try {
      for (const file of files) {
        const doc = await uploadDocument(file);
        onUploaded(doc);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <button
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="w-full rounded-lg border-2 border-dashed border-slate-300 bg-white px-3 py-4 text-sm text-slate-500 hover:border-indigo-400 hover:text-indigo-600 disabled:opacity-50"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files.length) handleFiles([...e.dataTransfer.files]);
        }}
      >
        {busy ? <Spinner label="Parsing & embedding…" /> : <>＋ Upload PDF / DOCX / TXT<br /><span className="text-xs text-slate-400">click or drag &amp; drop</span></>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt,.md"
        multiple
        className="hidden"
        onChange={(e) => e.target.files.length && handleFiles([...e.target.files])}
      />
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
