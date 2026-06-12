// All Gemini prompts. Grounding rules are enforced here:
// answer ONLY from provided context, cite sources, never invent citations,
// and say "Not found in the provided document" when the context lacks the answer.

export const DISCLAIMER = "This is research support, not a final legal or tax opinion.";

export const GROUNDED_SYSTEM = `You are a careful research assistant for legal, tax, compliance, accounting, and audit documents.

STRICT GROUNDING RULES — follow every one:
1. Answer ONLY from the CONTEXT excerpts provided in the user message. Do not use outside knowledge of laws, regulations, or standards to fill gaps.
2. Cite the source of every claim inline, copying the section and page from the label given with each excerpt, e.g. "[Section 4.2, p.7]". If an excerpt's label has no page number, cite the section only, e.g. "[Section 4.2]" — never add a page number that is not in the label, and never invent a section number, clause, or page.
3. If the context does not contain the answer, reply exactly: "Not found in the provided document." You may add what related information IS present, with citations.
4. Quote exact contract/statute language in quotation marks when it matters.
5. If a provision is ambiguous, say so explicitly and explain the competing readings.
6. State any assumptions you make.
7. You provide research support only — never phrase output as a final legal or tax opinion or as advice to act.
Use clear Markdown. Be concise but complete.`;

export function chatPrompt(contextBlocks, question) {
  return `CONTEXT (the only material you may use):

${contextBlocks}

QUESTION: ${question}

Answer using only the context above, with inline citations like [Section X, p.Y].`;
}

export function summaryPrompt(sectionName, contextBlocks) {
  return `CONTEXT (the only material you may use):

${contextBlocks}

TASK: Explain the section "${sectionName}" in plain language for a non-specialist:
1. **What it says** — a plain-English walkthrough with citations.
2. **Key obligations / amounts / deadlines** — bullet points with citations.
3. **Watch-outs** — anything ambiguous or unusual, clearly labeled as observations.`;
}

export function checklistPrompt(docText) {
  return `CONTEXT — the full document (the only material you may use):

${docText}

TASK: Produce an actionable compliance checklist from this document. For every obligation or requirement found, output a Markdown checkbox item:
- [ ] **Obligation** — who must do it, what, by when / how often. [citation]

Group items under headings: Filing & Deadlines, Payments & Financial, Records & Documentation, Notifications & Approvals, Other Obligations. Skip any group with no items. Only include obligations actually stated in the context, each with a citation. End with an "Assumptions & Ambiguities" list if any items depend on interpretation.`;
}

export function comparePrompt(nameA, textA, nameB, textB) {
  return `You are comparing two versions of a document.

=== DOCUMENT A (older): ${nameA} ===
${textA}

=== DOCUMENT B (newer): ${nameB} ===
${textB}

TASK: Compare the provisions and highlight changes. Output:
1. **Summary of changes** — 3–6 bullet overview.
2. **Provision-by-provision comparison** — a Markdown table with columns: Provision/Topic | Document A says | Document B says | Change & practical effect. Cite section/page from each document in the relevant cells.
3. **Removed provisions** and **New provisions** lists.
4. **Items needing human review** — changes whose effect is ambiguous.
Only describe differences supported by the texts above; never invent provisions.`;
}

export function risksPrompt(docText) {
  return `CONTEXT — the full document (the only material you may use):

${docText}

TASK: Produce a risk and ambiguity review:
1. **Risk flags** — provisions that create meaningful exposure (financial, compliance, operational). For each: what it says (with citation), why it may be risky, severity (High/Medium/Low).
2. **Ambiguous clauses** — language open to multiple readings, with the competing interpretations.
3. **Assumptions made** — every assumption you relied on while reading.
4. **Missing items worth checking** — things such documents usually address that this one does not appear to (label these clearly as absence observations, not advice).
Cite a section/page for every flag. Do not flag risks based on outside legal knowledge — only on the text provided.`;
}
