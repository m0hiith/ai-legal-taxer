# Demo script & example questions

Upload `services-agreement-v1.txt` (and `services-agreement-v2.txt` for the
comparison demo), then try the flows below.

## 1. Ask-your-document chat
- "What are the payment terms and what happens if payment is late?"
  → expect citations like [SECTION 4. FEES AND PAYMENT]
- "How long must the client retain original records?"
- "How can this agreement be terminated?"
- "What is the liability cap?"
- "How many audit support hours are included, and what do extra hours cost?"
- Grounding test (answer is NOT in the document):
  "What is the GST rate on manufactured goods?"
  → expect: "Not found in the provided document."

## 2. Section explanation
- Open the **Sections** tab and click "SECTION 7. LIABILITY" or
  "SECTION 5. TERM AND TERMINATION" for a plain-language walkthrough.

## 3. Compliance checklist
- Open the **Checklist** tab → Generate. Expect items like quarterly GST
  filing by the 18th, source documents within 5 business days, 6-year record
  retention — each with a citation.

## 4. Old vs new comparison
- Upload both versions, open **Compare**, pick v1 → v2. Expect it to flag:
  - GST filing changed from quarterly (18th) to monthly (15th)
  - Retainer INR 1,50,000 → 2,00,000; payment window 15 → 10 days
  - Interest 12% → 15%; liability cap reduced to 50% of fees
  - Record retention 6 → 8 years; new payroll, indemnity, breach-notice,
    auto-renewal, and data-breach clauses; arbitration moved to Mumbai
    with three arbitrators.

## 5. Risk flags
- Open the **Risks** tab → Analyze. Expect flags around the liability cap,
  the client indemnity (v2), "reasonable technical safeguards" ambiguity,
  and short cure/notice periods in v2.

## 6. Export
- Use the ↓ Markdown / ↓ PDF buttons on any generated checklist, summary,
  comparison, or chat transcript.
