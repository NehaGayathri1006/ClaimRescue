# Claim Rescue

## Verify before recording (delete this section afterwards)

- [ ] Draft step works in the UI: load **Prior authorization exception**, Analyze, Draft appeal. A letter appears with citations like [Policy p3], and Copy unlocks after all checklist items are ticked. If it fails, remove the letter segment from the demo and say so honestly.
- [ ] Load the three Apex PDFs. Note the verdict and confidence it actually shows. Confirm the earliest deadline is listed first and the retroactive-authorization clause (Section 4.4) shows as closed. Say only what you see on screen.
- [ ] Record on the same day you tested, since time-limit status depends on today's date.
- [ ] Add the demo video link to the top of `README.md`.

## 2-Minute Demo Script

**Prep:** All sample cases are fictional, text-based synthetic documents with no real patient information, except the Apex packet, which is also a synthetic test artifact. Model: Gemini Flash-Lite (`gemini-3.5-flash-lite`).

- **0:00–0:15 | Problem:** "Insurance denials sit waiting on specialists who know the policy language. A billing clerk can spot a denial, but building a defensible appeal takes expert time. Claim Rescue gives the clerk a cited first draft, with a human still in control."
- **0:15–0:50 | Appeal case:** Load **Prior authorization exception** and click **Analyze**. Show the appeal verdict, the policy exception evidence with its page chip, and the matching clinical notes. Click **Draft appeal**. Show that every factual sentence has a citation, point out the checklist and the disabled Copy button, then tick the boxes to enable it.
- **0:50–1:05 | Don't appeal:** Load **Valid out-of-network denial**. Show the no-appeal verdict and the policy exclusion. "The tool tells the clerk when not to appeal, and gives next steps instead of a letter."
- **1:05–1:40 | Hard case:** Upload the three Apex PDFs (a faxed partial denial, a plan document and an orthopedic note). Point out the deadlines listed earliest first with who each applies to, the time-limited clause marked open or closed against today's date, and any dropped or missing items under Needs review. "Two lines were denied for different reasons, and the plan has more than one deadline. The app surfaces all of them instead of guessing."
- **1:40–2:00 | Evaluation and scope:** "On five synthetic cases, across three runs: denial reasons 5/5, policy clauses 5/5, zero hallucinated quotes. Verdicts were 4/5 once and 5/5 twice, and the case that flipped was borderline, which is why uncertain results go to a human. These are clean synthetic documents, not real-world accuracy. Next: real redacted denials, OCR and expert review."

Optional if time allows: load **Fictional demo packet** to show the **human review** escalation when the exception evidence is missing.

## Evaluation and Next Steps

Three consecutive runs on the five synthetic cases:

| Run | Denial reason | Policy clause | Verdict | Hallucinated quotes |
|---|---|---|---|---|
| 1 | 5/5 | 5/5 | 4/5 | 0 |
| 2 | 5/5 | 5/5 | 5/5 | 0 |
| 3 | 5/5 | 5/5 | 5/5 | 0 |

The one verdict miss (`valid-out-of-network`, run 1) was a borderline case, and the model's output varies slightly between runs. The analysis now runs twice and escalates to human review when the two verdicts disagree. These numbers do not measure real-world accuracy.

Known limitations: tested on synthetic documents only; scanned PDFs are rejected (no OCR); a letter with several denied lines is analyzed as one claim; free-tier model limits may cause rate-limit errors.

Next steps: test on real redacted denials, add OCR for scanned documents, analyze multi-line denials per line, and add an expert review loop.

## Project Description

Claim Rescue helps a billing clerk turn a medical insurance denial into a reviewable, cited appeal draft. The clerk uploads the denial notice, the plan document and optional clinical notes. The server extracts text page by page and asks Gemini Flash-Lite to assess them, reporting a verdict, confidence, reasons, every deadline found, time-limited policy clauses marked open or closed, and supporting evidence. Each quote is checked against its source page and dropped if it cannot be matched. Weak evidence, missing documents, mismatched patient identifiers or inconsistent model verdicts escalate to human review. For appealable cases, the app drafts a cited letter with a pre-send checklist the clerk must complete before copying. Nothing is stored: no database, no agent framework. Tested on five synthetic cases, it matched denial reasons and policy clauses 5/5 in three runs with zero hallucinated quotes. It assists clerks and specialists; it does not replace specialist review.

## Pitch Line

"A $15/hour clerk plus this app gets a specialist-grade first draft, and every claim links back to its source."