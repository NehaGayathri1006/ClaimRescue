# Claim Rescue

## 2-Minute Demo Script

**Presenter prep:** All five packets are fictional, text-based synthetic cases with no real patient information. The model is Gemini Flash-Lite (`gemini-3.5-flash-lite`).

**Current dry-run caveat:** The three analysis verdict branches worked. The live appeal-draft request was rejected because Gemini returned a letter line without a source reference, so do not claim the letter-generation step succeeded in this build.

- **0:00–0:20 | Problem:** “A billing clerk can identify a denial, but assembling a defensible appeal usually takes specialist time. Claim Rescue turns the documents into a cited, reviewable draft while keeping a human in control.”
- **0:20–0:45 | Appeal case:** Load **Prior authorization exception**, click **Analyze**, and point out the appeal verdict, claim details, and exception evidence on policy page 3.
- **0:45–1:10 | Draft and verify:** The intended step is to review cited letter lines, uncertainties, and the checklist before copying. In the current live dry-run the draft was correctly blocked for an uncited line; present this as a known limitation, not a successful generated letter.
- **1:10–1:30 | Don’t appeal:** Load **Valid out-of-network denial**. Show the no-appeal verdict and the policy exclusion; explain that the app gives next steps instead of a letter.
- **1:30–1:45 | Human review:** Load **Fictional demo packet**. Show the escalation and missing specific emergency-exception documentation; this packet should not be presented as an appealable case.
- **1:45–2:00 | Evaluation and scope:** “These are five fictional, clean, text-based cases, not a measure of real-world accuracy. Two consecutive runs scored 5/5; the third scored 4/5 because the demo verdict flipped. The latest result is 5/5 denial reasons, 5/5 clauses, 4/5 verdicts, and zero dropped quotes.”

## Evaluation and Next Steps

The three-run check did not establish a stable 5/5: the first two runs matched all five expected verdicts, while the third missed `demo-case`; denial-reason and clause checks stayed 5/5, with zero hallucinated quotes dropped. Do not describe this as real-world accuracy. Next, test on real redacted denials, add OCR for scanned documents, and build an expert review loop.

## Project Description

Claim Rescue is a workspace for turning denial documents into reviewable appeal drafts. Clerks upload denial notices, policies, and optional clinical notes; the server extracts text page by page and asks Gemini Flash-Lite to assess the materials. Analysis reports claim details, policy and clinical evidence, verdict, confidence, reasons, and missing information. Every evidence quote is checked against its source document and page before display; unsupported quotes are dropped, and the result is escalated when support is weak or documents cannot be read. For appealable cases, the draft endpoint produces a cited letter, verification checklist, and uncertainties from the client-supplied analysis. The clerk can edit the letter and must complete the checklist before copying it. Uploaded documents and case analyses are not persisted by the app; evaluation summaries are written to JSON. No database or agent framework is used. Claim Rescue assists clerks; it does not replace specialist or clinical review.

## Pitch Line

“A $15/hour clerk plus this app does what a $60/hour specialist did, and every claim links back to its source.”