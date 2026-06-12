// Thin wrapper around the Google Gemini REST API.
// Uses the Gemini API (cloud) for BOTH generation and embeddings — no local model.
// The API key is read from process.env.GEMINI_API_KEY and is never hardcoded.

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-2.0-flash";
// text-embedding-004 was retired from the Gemini API; gemini-embedding-001 is
// its replacement and supports the same taskType hints.
const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";

function apiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    const err = new Error(
      "GEMINI_API_KEY is not set. Create backend/.env (see .env.example) with your Gemini API key."
    );
    err.status = 500;
    throw err;
  }
  return key;
}

async function geminiFetch(path, body) {
  const res = await fetch(`${API_BASE}${path}?key=${apiKey()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`Gemini API error (${res.status}): ${text.slice(0, 500)}`);
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }
  return res.json();
}

/**
 * Embed an array of texts. taskType: RETRIEVAL_DOCUMENT for chunks,
 * RETRIEVAL_QUERY for user questions. Returns an array of vectors.
 */
export async function embedTexts(texts, taskType = "RETRIEVAL_DOCUMENT") {
  // gemini-embedding-001 exposes embedContent (not batchEmbedContents),
  // so embed one text per request with limited concurrency.
  const CONCURRENCY = 8;
  const vectors = new Array(texts.length);
  let next = 0;
  async function worker() {
    while (next < texts.length) {
      const i = next++;
      const data = await geminiFetch(`/models/${EMBED_MODEL}:embedContent`, {
        content: { parts: [{ text: texts[i] }] },
        taskType,
      });
      vectors[i] = data.embedding.values;
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, texts.length) }, worker));
  return vectors;
}

export async function embedQuery(text) {
  const [v] = await embedTexts([text], "RETRIEVAL_QUERY");
  return v;
}

/**
 * Generate text with a system instruction and a user prompt.
 */
export async function generate(systemInstruction, userPrompt, { temperature = 0.2 } = {}) {
  const data = await geminiFetch(`/models/${CHAT_MODEL}:generateContent`, {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: { temperature, maxOutputTokens: 4096 },
  });
  const candidate = data.candidates?.[0];
  const text = candidate?.content?.parts?.map((p) => p.text).join("") ?? "";
  if (!text) {
    throw new Error(
      `Gemini returned no text (finishReason: ${candidate?.finishReason || "unknown"}).`
    );
  }
  return text.trim();
}

export const models = { CHAT_MODEL, EMBED_MODEL };
