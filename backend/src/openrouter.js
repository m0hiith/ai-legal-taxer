// Thin wrapper around the OpenRouter chat completions API (OpenAI-compatible).
// API key is read from process.env.OPENROUTER_API_KEY — never hardcoded.

const API_BASE = "https://openrouter.ai/api/v1";

const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL || "anthropic/claude-3.5-haiku";

function apiKey() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    const err = new Error(
      "OPENROUTER_API_KEY is not set. Create backend/.env (see .env.example) with your OpenRouter API key."
    );
    err.status = 500;
    throw err;
  }
  return key;
}

/**
 * Generate text with a system instruction and a user prompt via OpenRouter.
 */
export async function generate(systemInstruction, userPrompt, { temperature = 0.2 } = {}) {
  const res = await fetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
      "HTTP-Referer": "https://ai-legal-taxer.app",
      "X-Title": "AI Legal Tax Research",
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: userPrompt },
      ],
      temperature,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`OpenRouter API error (${res.status}): ${text.slice(0, 500)}`);
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenRouter returned no text.");
  }
  return text.trim();
}

export const models = { CHAT_MODEL };
