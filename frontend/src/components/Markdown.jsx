import { useMemo } from "react";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

export default function Markdown({ text }) {
  const html = useMemo(() => marked.parse(text || ""), [text]);
  return (
    <div
      className="prose-output text-sm leading-relaxed text-slate-700"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
