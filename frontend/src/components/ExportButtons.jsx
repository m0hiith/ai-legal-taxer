import { downloadMarkdown, downloadPdf } from "../lib/export.js";

export default function ExportButtons({ filename, content }) {
  if (!content) return null;
  const cls =
    "rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50";
  return (
    <div className="flex gap-2">
      <button className={cls} onClick={() => downloadMarkdown(filename, content)}>
        ↓ Markdown
      </button>
      <button className={cls} onClick={() => downloadPdf(filename, content)}>
        ↓ PDF
      </button>
    </div>
  );
}
