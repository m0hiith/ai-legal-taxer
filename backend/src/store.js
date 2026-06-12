// In-memory document store with BM25 full-text search.
// No embedding API required — search runs entirely in-process.

import crypto from "node:crypto";

const docs = new Map();

// BM25 hyper-parameters
const K1 = 1.5;
const B = 0.75;

function tokenize(text) {
  return text.toLowerCase().match(/\b[a-z][a-z0-9'-]*\b/g) || [];
}

function buildIndex(chunks) {
  const termFreqs = chunks.map((c) => {
    const tokens = tokenize(c.text);
    const freq = {};
    for (const t of tokens) freq[t] = (freq[t] || 0) + 1;
    return { freq, len: tokens.length };
  });

  const df = {};
  for (const { freq } of termFreqs) {
    for (const term of Object.keys(freq)) df[term] = (df[term] || 0) + 1;
  }

  const avgLen = termFreqs.reduce((s, f) => s + f.len, 0) / (termFreqs.length || 1);
  return { termFreqs, df, avgLen, N: chunks.length };
}

function bm25(query, index, chunkIdx) {
  const { termFreqs, df, avgLen, N } = index;
  const { freq, len } = termFreqs[chunkIdx];
  let score = 0;
  for (const term of tokenize(query)) {
    const f = freq[term] || 0;
    if (f === 0) continue;
    const n = df[term] || 0;
    const idf = Math.log((N - n + 0.5) / (n + 0.5) + 1);
    const tf = (f * (K1 + 1)) / (f + K1 * (1 - B + B * (len / avgLen)));
    score += idf * tf;
  }
  return score;
}

export function addDocument({ name, chunks, sections }) {
  const id = crypto.randomUUID();
  const index = buildIndex(chunks);
  docs.set(id, { id, name, uploadedAt: new Date().toISOString(), sections, chunks, index });
  return docs.get(id);
}

export function getDocument(id) {
  const doc = docs.get(id);
  if (!doc) {
    const err = new Error("Document not found. It may have been removed (the store is in-memory).");
    err.status = 404;
    throw err;
  }
  return doc;
}

export function listDocuments() {
  return [...docs.values()].map(({ id, name, uploadedAt, sections, chunks }) => ({
    id,
    name,
    uploadedAt,
    sections,
    chunkCount: chunks.length,
  }));
}

export function removeDocument(id) {
  docs.delete(id);
}

/** Top-k chunks for a plain-text query using BM25. */
export function search(docId, queryText, k = 6) {
  const doc = getDocument(docId);
  return doc.chunks
    .map((c, i) => ({ ...c, score: bm25(queryText, doc.index, i) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** All text of one section, in document order. */
export function sectionText(docId, sectionName) {
  const doc = getDocument(docId);
  const matching = doc.chunks.filter((c) => c.section === sectionName);
  return matching.length ? matching : doc.chunks.slice(0, 4);
}

/** Full document text, capped so prompts stay a reasonable size. */
export function fullText(docId, capChars = 90000) {
  const doc = getDocument(docId);
  let out = "";
  for (const c of doc.chunks) {
    const label = `\n\n[${c.section}${c.pageStart != null ? ` | p.${c.pageStart}` : ""}]\n`;
    if (out.length + label.length + c.text.length > capChars) break;
    out += label + c.text;
  }
  return out;
}
