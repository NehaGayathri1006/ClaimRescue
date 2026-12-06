import { requestJson } from "@/lib/llm";

type Evidence = { doc: "denial" | "policy" | "notes"; page: number; quote: string; why: string };
type Analysis = {
  verdict: "appeal" | "no_appeal" | "human_review";
  claim: { number: string | null; reason: string; codes: string[] };
  deadlines: { label: string; date: string | null; appliesTo: "member" | "provider" | "unknown"; source: { doc: "denial" | "policy" | "notes"; page: number } }[];
  timeLimits: { clause: string; description: string; deadline: string | null; status: "open" | "closed" | "unknown" }[];
  policyEvidence: Evidence[];
  clinicalEvidence: Evidence[];
  reasons: string[];
  missing: string[];
};
type Draft = { letter: string; checklist: string[]; uncertainties: string[] };

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Expected analysis JSON." }, { status: 400 }); }
  const raw = body && typeof body === "object" && "result" in body ? body.result : body;
  if (!raw || typeof raw !== "object" || !("verdict" in raw) ||
      !["appeal", "no_appeal", "human_review"].includes(String(raw.verdict)))
    return Response.json({ error: "Invalid analysis verdict." }, { status: 400 });
  const verdict = String(raw.verdict);
  if (verdict !== "appeal") return Response.json({
    letter: null,
    nextSteps: verdict === "human_review"
      ? "Have a qualified reviewer resolve the flagged issues before deciding whether to appeal."
      : "The analysis recommends no appeal; review its reasons and retain the denial records.",
  });

  const analysis = raw as Analysis;
  if (!analysis.claim || !Array.isArray(analysis.policyEvidence) || !Array.isArray(analysis.clinicalEvidence))
    return Response.json({ error: "Analysis is missing claim or evidence data." }, { status: 400 });
  const evidence = [...analysis.policyEvidence, ...analysis.clinicalEvidence].filter((item) =>
    item && ["denial", "policy", "notes"].includes(item.doc) && Number.isInteger(item.page) &&
    item.page > 0 && typeof item.quote === "string" && item.quote.trim());
  const source = JSON.stringify({
    claim: analysis.claim, deadlines: analysis.deadlines ?? [], timeLimits: analysis.timeLimits ?? [],
    policyEvidence: evidence.filter((item) => item.doc === "policy"),
    clinicalEvidence: evidence.filter((item) => item.doc !== "policy"),
    reasons: analysis.reasons ?? [], missing: analysis.missing ?? [],
  });
  const prompt = `Write a concise appeal letter using only facts and verbatim quotes in this analysis JSON. Do not infer or add names, dates, clinical facts, or policy terms. Put one factual sentence on each line and end every line with an exact source reference such as [Policy p3], [Denial p1], or [Notes p1], matching the supplied evidence. Omit greeting, headings, and sign-off. Omit unsupported claims and list missing details in uncertainties. Return JSON only: {"letter":"","checklist":[],"uncertainties":[]}. The checklist must specifically say to verify patient name and claim number, confirm the deadline from claim data, confirm the plan year, and attach the documents named in the analysis.\n\n${source}`;
  let draft: Draft;
  try { draft = await requestJson<Draft>(prompt, 3000); } catch (error) {
    const message = error instanceof Error ? error.message : "Draft service failed.";
    return Response.json({ error: message }, { status: message.includes("ANTHROPIC_API_KEY") ? 500 : 502 });
  }
  if (!draft || typeof draft !== "object" || typeof draft.letter !== "string" ||
      !Array.isArray(draft.checklist) || !Array.isArray(draft.uncertainties) || (evidence.length > 0 && !draft.letter.trim()))
    return Response.json({ error: "Draft service returned an invalid shape." }, { status: 502 });

  const labels = { denial: "Denial", policy: "Policy", notes: "Notes" };
  const allowed = new Set(evidence.map((item) => `[${labels[item.doc]} p${item.page}]`.toLowerCase()));
  const unreferencedFacts = (letter: string) => {
    const unverified: string[] = [];
    let signatureBlock = false;
    for (const rawLine of letter.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^(?:sincerely|respectfully|regards|best regards|kind regards|thank you)[,!. ]*$/i.test(line)) {
        signatureBlock = true;
        continue;
      }
      if (signatureBlock || /^(?:dear\b|hello\b|hi\b|to whom it may concern\b|subject\s*:|re\s*:|reference\s*:|claim reference\s*:|signature\b|signed by\b|representative name\b)/i.test(line)) continue;

      const parts = line.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [line];
      const sentences: string[] = [];
      for (const part of parts) {
        const sentence = part.trim();
        if (!sentence) continue;
        if (/^(?:\[(?:Denial|Policy|Notes) p\d+\]\s*)+$/.test(sentence) && sentences.length)
          sentences[sentences.length - 1] += ` ${sentence}`;
        else sentences.push(sentence);
      }
      for (const sentence of sentences) {
        const describesRecord = /\b(?:denial|denied|policy|clinical|medical|records?|notes?|claim|service|authorization|provider|patient|coverage|plan|diagnosis|procedure|code|deadline|treatment|emergency|exception)\b/i.test(sentence);
        const statesFact = /\b(?:is|are|was|were|has|have|had|states?|indicates?|shows?|documents?|confirms?|lists?|identifies?|reports?|requires?|covers?|excludes?|allows?|includes?|contains?|defines?|apply|applies|provided|performed|submitted|received|occurred|recorded|treated|diagnosed|found|noted|obtained|requested|missing|absent|denied)\b/i.test(sentence);
        if (!describesRecord || !statesFact) continue;
        const citations = [...sentence.matchAll(/\[(Denial|Policy|Notes) p\d+\]/gi)].map(([citation]) => citation);
        if (!citations.length || citations.some((citation) => !allowed.has(citation.toLowerCase()))) unverified.push(sentence);
      }
    }
    return [...new Set(unverified)];
  };
  let unverified = unreferencedFacts(draft.letter);
  if (unverified.length) {
    const retryPrompt = `${prompt}\n\nThese exact factual sentences lack a matching source reference: ${JSON.stringify(unverified)}. Add a reference that exactly matches the supplied evidence to each sentence, or remove the sentence if the evidence does not support it. Return the same JSON shape.`;
    try {
      const retryDraft = await requestJson<Draft>(retryPrompt, 3000);
      if (retryDraft && typeof retryDraft.letter === "string" && Array.isArray(retryDraft.checklist) &&
          Array.isArray(retryDraft.uncertainties) && (evidence.length === 0 || retryDraft.letter.trim())) draft = retryDraft;
    } catch { /* Keep the initial letter and flag any remaining unverified claims. */ }
    unverified = unreferencedFacts(draft.letter);
  }

  const required = [
    "Verify the patient name against the patient record and source documents.",
    `Verify claim number${analysis.claim.number ? ` ${analysis.claim.number}` : ""} against the denial notice.`,
    `Confirm the deadline from the claim data${analysis.deadlines?.[0]?.date ? ` (${analysis.deadlines[0].date})` : ""}.`,
    "Confirm the plan year against the policy document.",
    "Attach the denial notice, policy document, and clinical/supporting documents named in the analysis.",
  ];
  return Response.json({
    letter: draft.letter, checklist: [...new Set([...draft.checklist.filter((item) => typeof item === "string"), ...required])],
    uncertainties: [...draft.uncertainties.filter((item) => typeof item === "string"), ...unverified.map((sentence) => `Unverified claim: ${sentence}`)],
  });
}