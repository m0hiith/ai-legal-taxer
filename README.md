# AI Legal / Tax Research Assistant

A RAG-based **research support** web app for understanding legal, tax, compliance,
accounting, and audit documents. Upload a document, then ask grounded questions,
explain sections in plain language, generate compliance checklists, compare old vs
new versions, surface risk flags, and export results.

> ⚖️ **Positioning:** This tool is research support only. It is **not** a final
> legal or tax opinion, and every generated answer carries that disclaimer.
> Consult a qualified professional before acting on anything it produces.

## How it works (important note on the AI)

This app uses the **Google Gemini API (cloud)** for **both** generation and
embeddings — there is **no local model and no fine-tuning**:

- **Generation:** `gemini-2.5-flash` (configurable via `GEMINI_CHAT_MODEL`;
  the free tier no longer has quota for `gemini-2.0-flash`)
- **Embeddings:** `gemini-embedding-001` (configurable via `GEMINI_EMBED_MODEL`;
  `text-embedding-004` has been retired from the Gemini API — this is its successor)

Pipeline: upload (PDF/DOCX/TXT) → parse (`pdf-parse` / `mammoth`) → chunk
(~800 tokens with ~100-token overlap, tracking section headings and page
numbers) → embed → in-memory cosine-similarity vector store → on each
question, retrieve top-k chunks → send to Gemini with a strict grounding
prompt that requires inline citations like `[Section 4.2, p.7]` and the
literal reply *"Not found in the provided document."* when the context lacks
the answer.

Documents live **in memory only** — restarting the backend clears them. No
external or paid database is used.

## Folder structure

```
backend/        Node.js + Express API (RAG pipeline, Gemini calls)
  src/
    server.js   Routes: upload, chat, summarize, checklist, compare, risks
    gemini.js   Gemini REST wrapper (generation + embeddings)
    parse.js    PDF/DOCX/TXT parsing with per-page text
    chunker.js  ~800-token chunking with section/page metadata
    store.js    In-memory cosine-similarity vector store
    prompts.js  Grounding system prompt + task prompts
frontend/       React + Vite + Tailwind single-page app
sample-docs/    Sample agreement (v1 & v2) + demo questions
```

## Setup

Requirements: Node.js 18+ (tested on Node 22) and a Gemini API key
(free tier works) from <https://aistudio.google.com/apikey>.

### 1. Configure the API key

```bash
cd backend
cp .env.example .env
# edit .env and set:
# GEMINI_API_KEY=your-key-here
```

The key is read from `process.env.GEMINI_API_KEY` via `dotenv`. It is never
hardcoded and never sent to the frontend. **Do not commit `.env`.**

### 2. Run the backend

```bash
cd backend
npm install
npm run dev        # http://localhost:3001
```

### 3. Run the frontend (second terminal)

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxies /api to the backend)
```

Open <http://localhost:5173>, upload `sample-docs/services-agreement-v1.txt`,
and follow `sample-docs/demo-questions.md` for a scripted demo.

## Features

| Feature | Where | Notes |
|---|---|---|
| Document upload | Sidebar | PDF, DOCX, TXT (≤20 MB); parsed, chunked, embedded |
| Ask-your-document chat | 💬 Ask | Top-k retrieval; every answer cites section/page; retrieved sources are inspectable |
| Section summaries | 📑 Sections | Plain-language explanation of any detected section |
| Compliance checklist | ✅ Checklist | Actionable obligations with citations, grouped by theme |
| Old vs new comparison | 🔀 Compare | Provision-by-provision diff of two uploaded documents |
| Risk flags & assumptions | ⚠️ Risks | Ambiguous clauses, risk severity, model assumptions |
| Export | All result panels | Download as Markdown or PDF |

## Grounding rules

The system prompt instructs Gemini to:
1. answer **only** from the retrieved context (no outside legal knowledge),
2. cite every claim using the section/page labels attached to each retrieved chunk,
3. reply *"Not found in the provided document."* when the context lacks the answer,
4. flag ambiguity and state assumptions.

The backend additionally appends *"This is research support, not a final legal
or tax opinion."* to **every** generated answer, so the disclaimer cannot be
omitted by the model. The UI shows a persistent disclaimer banner and footer.

## API quick reference

| Method & path | Body | Purpose |
|---|---|---|
| `POST /api/documents` | multipart `file` | Upload + index a document |
| `GET /api/documents` | — | List documents & detected sections |
| `DELETE /api/documents/:id` | — | Remove a document |
| `POST /api/chat` | `{docId, question}` | Grounded Q&A with citations |
| `POST /api/summarize` | `{docId, section}` | Plain-language section summary |
| `POST /api/checklist` | `{docId}` | Compliance checklist |
| `POST /api/compare` | `{docIdA, docIdB}` | Old vs new comparison |
| `POST /api/risks` | `{docId}` | Risk flags & assumptions |
| `GET /api/health` | — | Health + key-configured check |

## Limitations

- In-memory store: uploads are lost on backend restart.
- Scanned/image-only PDFs are not OCR'd — only extractable text is indexed.
- Section detection is heuristic (heading patterns); unusual formatting may
  group text under "Preamble / Front matter".
- LLM output can still contain errors even with grounding — always verify
  against the cited source text.
