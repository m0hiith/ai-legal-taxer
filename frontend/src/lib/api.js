const BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export async function uploadDocument(file) {
  const form = new FormData();
  form.append("file", file);
  return handle(await fetch(`${BASE}/api/documents`, { method: "POST", body: form }));
}

export async function listDocuments() {
  return handle(await fetch(`${BASE}/api/documents`));
}

export async function deleteDocument(id) {
  return handle(await fetch(`${BASE}/api/documents/${id}`, { method: "DELETE" }));
}

async function post(path, body) {
  return handle(
    await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export const askQuestion = (docId, question) => post("/api/chat", { docId, question });
export const summarizeSection = (docId, section) => post("/api/summarize", { docId, section });
export const generateChecklist = (docId) => post("/api/checklist", { docId });
export const compareDocuments = (docIdA, docIdB) => post("/api/compare", { docIdA, docIdB });
export const analyzeRisks = (docId) => post("/api/risks", { docId });
