import dotenv from "dotenv";
// override:true so the key in backend/.env wins over any stale key in the shell.
dotenv.config({ override: true });
import express from "express";
import cors from "cors";
import multer from "multer";

import { parseFile } from "./parse.js";
import { chunkDocument } from "./chunker.js";
import * as store from "./store.js";
import { generate, models } from "./openrouter.js";
import {
  DISCLAIMER,
  GROUNDED_SYSTEM,
  chatPrompt,
  summaryPrompt,
  checklistPrompt,
  comparePrompt,
  risksPrompt,
} from "./prompts.js";

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

// Guarantee the research-support disclaimer on every generated answer,
// even if the model omitted or rephrased it.
function withDisclaimer(text) {
  const cleaned = text.replace(/this is research support[^.\n]*\.?/gi, "").trimEnd();
  return `${cleaned}\n\n---\n*${DISCLAIMER}*`;
}

function citationLabel(chunk) {
  const page =
    chunk.pageStart == null
      ? ""
      : chunk.pageStart === chunk.pageEnd
        ? ` | p.${chunk.pageStart}`
        : ` | p.${chunk.pageStart}–${chunk.pageEnd}`;
  return `${chunk.section}${page}`;
}

function contextBlocks(chunks) {
  return chunks
    .map((c, i) => `[SOURCE ${i + 1} | ${citationLabel(c)}]\n${c.text}`)
    .join("\n\n---\n\n");
}

const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// ---------- Documents ----------

app.post(
  "/api/documents",
  upload.single("file"),
  asyncRoute(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded (field name: file)." });
    }
    const pages = await parseFile(req.file.buffer, req.file.originalname);
    const { chunks, sections } = chunkDocument(pages);
    if (!chunks.length) {
      return res.status(400).json({ error: "No readable text found in the file." });
    }
    const doc = store.addDocument({ name: req.file.originalname, chunks, sections });
    res.json({
      id: doc.id,
      name: doc.name,
      uploadedAt: doc.uploadedAt,
      sections: doc.sections,
      chunkCount: doc.chunks.length,
    });
  })
);

app.get("/api/documents", (_req, res) => res.json(store.listDocuments()));

app.delete("/api/documents/:id", (req, res) => {
  store.removeDocument(req.params.id);
  res.json({ ok: true });
});

// ---------- RAG chat ----------

app.post(
  "/api/chat",
  asyncRoute(async (req, res) => {
    const { docId, question, k = 6 } = req.body;
    if (!docId || !question) {
      return res.status(400).json({ error: "docId and question are required." });
    }
    const hits = store.search(docId, question, k);
    const answer = await generate(GROUNDED_SYSTEM, chatPrompt(contextBlocks(hits), question));
    res.json({
      answer: withDisclaimer(answer),
      sources: hits.map((h) => ({
        section: h.section,
        pageStart: h.pageStart,
        pageEnd: h.pageEnd,
        score: Number(h.score.toFixed(3)),
        preview: h.text.slice(0, 200),
      })),
    });
  })
);

// ---------- Section summary ----------

app.post(
  "/api/summarize",
  asyncRoute(async (req, res) => {
    const { docId, section } = req.body;
    if (!docId || !section) {
      return res.status(400).json({ error: "docId and section are required." });
    }
    const chunks = store.sectionText(docId, section);
    const answer = await generate(GROUNDED_SYSTEM, summaryPrompt(section, contextBlocks(chunks)));
    res.json({ answer: withDisclaimer(answer) });
  })
);

// ---------- Compliance checklist ----------

app.post(
  "/api/checklist",
  asyncRoute(async (req, res) => {
    const { docId } = req.body;
    if (!docId) return res.status(400).json({ error: "docId is required." });
    const answer = await generate(GROUNDED_SYSTEM, checklistPrompt(store.fullText(docId)));
    res.json({ answer: withDisclaimer(answer) });
  })
);

// ---------- Old vs new comparison ----------

app.post(
  "/api/compare",
  asyncRoute(async (req, res) => {
    const { docIdA, docIdB } = req.body;
    if (!docIdA || !docIdB) {
      return res.status(400).json({ error: "docIdA and docIdB are required." });
    }
    const a = store.getDocument(docIdA);
    const b = store.getDocument(docIdB);
    const answer = await generate(
      GROUNDED_SYSTEM,
      comparePrompt(a.name, store.fullText(docIdA, 45000), b.name, store.fullText(docIdB, 45000))
    );
    res.json({ answer: withDisclaimer(answer) });
  })
);

// ---------- Risk flags & assumptions ----------

app.post(
  "/api/risks",
  asyncRoute(async (req, res) => {
    const { docId } = req.body;
    if (!docId) return res.status(400).json({ error: "docId is required." });
    const answer = await generate(GROUNDED_SYSTEM, risksPrompt(store.fullText(docId)));
    res.json({ answer: withDisclaimer(answer) });
  })
);

// ---------- Health ----------

app.get("/api/health", (_req, res) =>
  res.json({
    ok: true,
    openRouterKeyConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    models,
  })
);

// ---------- Errors ----------

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
  if (!process.env.OPENROUTER_API_KEY) {
    console.warn("WARNING: OPENROUTER_API_KEY is not set — copy .env.example to .env and add your key.");
  }
});
