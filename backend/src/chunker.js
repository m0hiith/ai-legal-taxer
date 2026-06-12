// Splits parsed pages into ~800-token chunks (~3200 chars) with ~100-token
// (~400 char) overlap, tracking the nearest section heading and page range
// for every chunk so answers can cite "[Section 4.2, p.7]".

const CHUNK_CHARS = 3200; // ~800 tokens at ~4 chars/token
const OVERLAP_CHARS = 400; // ~100 tokens

const HEADING_PATTERNS = [
  /^(section|article|clause|part|chapter|schedule|annex|annexure|appendix|exhibit|rule|regulation)\s+[\dIVXLC]+[\dA-Za-z().\-]*\s*[:.\-–—]?\s*(.*)$/i,
  /^§\s*[\d.]+\s*(.*)$/,
  /^(\d+(?:\.\d+)*)[.)]\s+([A-Z][^.]{2,80})$/, // "4.2 Payment Terms"
  /^([A-Z][A-Z0-9 ,&'()\-\/]{4,80})$/, // ALL-CAPS heading line
];

function detectHeading(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 100) return null;
  // Skip lines that are clearly sentences (end with normal punctuation + lowercase content)
  if (/[a-z]{3,}[.;,]$/.test(trimmed)) return null;
  for (const re of HEADING_PATTERNS) {
    if (re.test(trimmed)) return trimmed.replace(/\s+/g, " ");
  }
  return null;
}

/**
 * pages: [{ page, text }]
 * Returns { chunks, sections }.
 *   chunks: [{ id, text, section, pageStart, pageEnd }]
 *   sections: [{ name, page }]
 */
export function chunkDocument(pages) {
  // Flatten into lines that each remember their page and current section.
  const lines = [];
  let currentSection = "Preamble / Front matter";
  const sections = [];
  const seenSections = new Set();

  for (const { page, text } of pages) {
    for (const raw of text.split(/\r?\n/)) {
      const heading = detectHeading(raw);
      if (heading) {
        currentSection = heading;
        if (!seenSections.has(heading)) {
          seenSections.add(heading);
          sections.push({ name: heading, page });
        }
      }
      lines.push({ page, section: currentSection, text: raw });
    }
  }

  const chunks = [];
  let buf = [];
  let bufLen = 0;

  const flush = () => {
    if (!bufLen) return;
    const text = buf.map((l) => l.text).join("\n").trim();
    if (!text) {
      buf = [];
      bufLen = 0;
      return;
    }
    const pagesIn = buf.map((l) => l.page).filter((p) => p != null);
    chunks.push({
      id: chunks.length,
      text,
      section: buf[Math.floor(buf.length / 2)].section,
      pageStart: pagesIn.length ? Math.min(...pagesIn) : null,
      pageEnd: pagesIn.length ? Math.max(...pagesIn) : null,
    });
    // Keep the tail of the buffer as overlap for the next chunk.
    let overlap = [];
    let overlapLen = 0;
    for (let i = buf.length - 1; i >= 0 && overlapLen < OVERLAP_CHARS; i--) {
      overlap.unshift(buf[i]);
      overlapLen += buf[i].text.length + 1;
    }
    buf = overlap;
    bufLen = overlapLen;
  };

  for (const line of lines) {
    buf.push(line);
    bufLen += line.text.length + 1;
    if (bufLen >= CHUNK_CHARS) flush();
  }
  flush();

  return { chunks, sections };
}
