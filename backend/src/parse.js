// File parsing: PDF (with per-page text), DOCX, and TXT.
// Import pdf-parse's inner module directly to avoid its debug-mode
// file read that breaks under ESM imports.
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";

async function renderPage(pageData) {
  const tc = await pageData.getTextContent();
  // Join text items, inserting newlines when the y-position changes so
  // headings stay on their own lines.
  let lastY = null;
  let text = "";
  for (const item of tc.items) {
    const y = item.transform[5];
    if (lastY !== null && Math.abs(y - lastY) > 1) text += "\n";
    else if (text && !text.endsWith("\n")) text += " ";
    text += item.str;
    lastY = y;
  }
  return text;
}

/**
 * Parse an uploaded file into pages: [{ page: number|null, text: string }].
 * DOCX/TXT have no real pages, so they come back as a single page:null block.
 */
export async function parseFile(buffer, filename) {
  const ext = filename.toLowerCase().split(".").pop();

  if (ext === "pdf") {
    const pages = [];
    await pdfParse(buffer, {
      version: "v2.0.550", // newest pdf.js bundled with pdf-parse; the default v1.10 fails on many modern PDFs
      pagerender: async (pageData) => {
        const text = await renderPage(pageData);
        pages.push(text);
        return text;
      },
    });
    return pages.map((text, i) => ({ page: i + 1, text }));
  }

  if (ext === "docx") {
    const { value } = await mammoth.extractRawText({ buffer });
    return [{ page: null, text: value }];
  }

  if (ext === "txt" || ext === "md") {
    return [{ page: null, text: buffer.toString("utf-8") }];
  }

  const err = new Error(`Unsupported file type ".${ext}". Upload PDF, DOCX, or TXT.`);
  err.status = 400;
  throw err;
}
