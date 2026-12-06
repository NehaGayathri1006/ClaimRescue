"use client";

import { useState } from "react";
import { Badge, Banner, Button, Card } from "@/components/ui";

type Doc = "denial" | "policy" | "notes";
type Evidence = { doc: Doc; page: number; quote: string; why: string };
type Analysis = {
  claim: { number: string | null; reason: string; codes: string[] };
  deadlines: { label: string; date: string | null; appliesTo: "member" | "provider" | "unknown"; source: { doc: Doc; page: number } }[];
  timeLimits: { clause: string; description: string; deadline: string | null; status: "open" | "closed" | "unknown" }[];
  policyEvidence: Evidence[];
  clinicalEvidence: Evidence[];
  verdict: "appeal" | "no_appeal" | "human_review";
  confidence: "high" | "medium" | "low";
  reasons: string[];
  missing: string[];
  dropped: { doc: string; page: number | string; quote: string }[];
};
type Draft = { letter: string | null; nextSteps?: string; checklist?: string[]; uncertainties?: string[] };
type Files = Record<Doc, File | null>;
const sampleCases = [
  { id: "demo-case", label: "Fictional demo packet", description: "Needs human review" },
  { id: "wrong-coding", label: "Wrong coding denial", description: "Appeal likely" },
  { id: "medical-necessity", label: "Not medically necessary denial", description: "Appeal likely" },
  { id: "prior-auth-exception", label: "Prior authorization exception", description: "Appeal likely" },
  { id: "valid-out-of-network", label: "Valid out-of-network denial", description: "No appeal" },
];

function formatFileSize(size: number) {
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function Upload({ files, loading, onFile, onSample, onAnalyze }: {
  files: Files; loading: boolean; onFile: (doc: Doc, file: File | null) => void;
  onSample: (sample: string) => void; onAnalyze: () => void;
}) {
  return (
    <Card className="px-5 py-6 sm:px-7">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-accent">Step 1 · Upload</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">Add the claim documents</h2>
        <p className="mt-1 text-sm text-muted">PDF files are processed in memory and are not saved.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {(["denial", "policy", "notes"] as const).map((doc) => {
          const label = doc === "denial" ? "Denial letter" : doc === "policy" ? "Policy" : "Clinical notes · optional";
          return (
            <div key={doc} className="min-w-0">
              <span className="mb-2 block text-sm font-semibold text-ink">{label}</span>
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) onFile(doc, file); }}
                className="relative flex min-h-28 flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface-muted px-3 py-4 text-center transition-colors hover:border-accent hover:bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-focus"
              >
                <input type="file" accept="application/pdf,.pdf" aria-label={`Choose ${label} PDF`}
                  onChange={(event) => onFile(doc, event.target.files?.[0] ?? null)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                <span aria-hidden="true" className="mb-2 grid size-8 place-items-center rounded-lg border border-line bg-surface text-xs font-bold text-accent">PDF</span>
                <span className="text-sm font-medium text-ink">Drop PDF here or browse</span>
                <span className="mt-1 text-xs text-muted">PDF · maximum 10 MB</span>
              </div>
              {files[doc] && <div className="mt-2 flex min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm">
                <span className="min-w-0 truncate text-ink">{files[doc].name}<span className="ml-2 text-xs text-muted">{formatFileSize(files[doc].size)}</span></span>
                <button type="button" aria-label={`Remove ${label}`} onClick={() => onFile(doc, null)}
                  className="grid size-8 shrink-0 place-items-center rounded-md text-lg leading-none text-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">×</button>
              </div>}
            </div>
          );
        })}
      </div>
      <div className="mt-7 border-t border-line pt-5">
        <h3 className="text-sm font-semibold text-ink">Try a sample case</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sampleCases.map((sample) => <button key={sample.id} type="button" onClick={() => onSample(sample.id)}
            className="min-w-0 rounded-lg border border-line bg-surface px-3 py-3 text-left hover:border-accent hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
            <span className="block text-sm font-semibold text-ink">{sample.label}</span>
            <span className="mt-1 block text-xs text-muted">{sample.description}</span>
          </button>)}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button type="button" variant="primary" onClick={onAnalyze} disabled={!files.denial || !files.policy} loading={loading}>
          {loading ? "Analyzing…" : "Analyze documents"}
        </Button>
        <span className="text-sm text-muted">Denial letter and policy are required.</span>
      </div>
    </Card>
  );
}

function Results({ analysis, onBack, onContinue }: { analysis: Analysis; onBack: () => void; onContinue: () => void }) {
  const verdictVariant = analysis.verdict === "appeal" ? "success" :
    analysis.verdict === "no_appeal" ? "neutral" : "warning";
  const verdictLabel = analysis.verdict === "appeal" ? "Appeal recommended" :
    analysis.verdict === "no_appeal" ? "Appeal not recommended" : "Needs human review";
  const evidence = [...analysis.policyEvidence, ...analysis.clinicalEvidence];
  const warnings = [...analysis.missing, ...analysis.dropped.map((item) => `Could not verify a quote from ${item.doc} p${item.page}`)];
  const sortedDeadlines = [...analysis.deadlines].sort((a, b) => {
    const time = (date: string | null) => date ? Date.parse(`${date}T00:00:00Z`) : Number.POSITIVE_INFINITY;
    const first = time(a.date);
    const second = time(b.date);
    return (Number.isFinite(first) ? first : Number.POSITIVE_INFINITY) - (Number.isFinite(second) ? second : Number.POSITIVE_INFINITY);
  });
  const daysUntil = (date: string | null) => {
    if (!date) return null;
    const today = new Date();
    const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
    const target = Date.parse(`${date}T00:00:00Z`);
    return Number.isFinite(target) ? Math.ceil((target - todayUtc) / 86_400_000) : null;
  };
  return (
    <Card className="min-w-0 px-5 py-6 sm:px-7">
      <p className="text-xs font-bold uppercase tracking-[0.1em] text-accent">02 / Review</p>
      <div className="mt-3 rounded-xl border border-line bg-surface-muted p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={verdictVariant} className="px-3 py-1.5 text-sm">{verdictLabel}</Badge>
          <Badge>{analysis.confidence} confidence</Badge>
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-normal text-ink">Review recommendation</h2>
        <ul className="mt-3 space-y-1.5 text-sm leading-6 text-muted">
          {(analysis.reasons.slice(0, 2).length ? analysis.reasons.slice(0, 2) : [analysis.claim.reason || "No reason was provided."]).map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}
        </ul>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Card className="px-4 py-4 shadow-none">
          <h3 className="text-sm font-semibold text-ink">Deadlines</h3>
          {sortedDeadlines.length ? <ul className="mt-3 space-y-3">{sortedDeadlines.map((item, index) => {
            const days = daysUntil(item.date);
            const urgent = days !== null && days < 14;
            return <li key={`${item.source.doc}-${item.source.page}-${index}`} className="flex items-start justify-between gap-3 border-t border-line pt-3 first:border-0 first:pt-0">
              <div className="min-w-0">
                <p className="text-sm font-medium leading-5 text-ink">{item.label}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{item.date || "Date not established"} · applies to {item.appliesTo}</p>
                <p className="text-xs text-muted">Source: {item.source.doc} p{item.source.page}</p>
              </div>
              {days !== null && <Badge variant={urgent ? "danger" : "neutral"}>{days < 0 ? "Closed" : `${days} days left`}</Badge>}
            </li>;
          })}</ul> : <p className="mt-2 text-sm text-muted">No deadlines identified.</p>}
        </Card>
        <Card className="px-4 py-4 shadow-none">
          <h3 className="text-sm font-semibold text-ink">Time limits</h3>
          {analysis.timeLimits.length ? <ul className="mt-3 space-y-3">{analysis.timeLimits.map((item, index) => <li key={`${item.clause}-${index}`} className="border-t border-line pt-3 first:border-0 first:pt-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">{item.clause}</p>
              <Badge variant={item.status === "open" ? "success" : item.status === "closed" ? "danger" : "neutral"}>{item.status}</Badge>
            </div>
            <p className="mt-1 text-sm leading-5 text-muted">{item.description}</p>
            <p className="mt-1 text-xs text-muted">Deadline: {item.deadline || "Unknown"}</p>
          </li>)}</ul> : <p className="mt-2 text-sm text-muted">No applicable time limits identified.</p>}
        </Card>
      </div>
      <Card className="mt-4 px-4 py-4 shadow-none">
        <h3 className="text-sm font-semibold text-ink">Claim details</h3>
        <dl className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-muted">Claim number</dt><dd className="mt-1 break-words text-sm text-ink">{analysis.claim.number || "Not identified"}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-muted">Codes</dt><dd className="mt-1 text-sm text-ink">{analysis.claim.codes.length ? analysis.claim.codes.join(", ") : "None identified"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-muted">Denial reason</dt><dd className="mt-1 text-sm leading-6 text-ink">{analysis.claim.reason || "Not identified"}</dd></div>
        </dl>
      </Card>
      <div className="mt-5">
        <h3 className="text-sm font-semibold text-ink">Evidence</h3>
        {evidence.length ? <ul className="mt-2 divide-y divide-line">
          {evidence.map((item, index) => (
            <li key={`${item.doc}-${item.page}-${index}`} className="py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-accent">{item.doc} · page {item.page}</p>
              <blockquote className="mt-1 border-l-2 border-accent pl-3 text-sm leading-6 text-ink">“{item.quote}”</blockquote>
              <p className="mt-1 text-xs leading-5 text-muted">{item.why}</p>
            </li>
          ))}
        </ul> : <p className="mt-2 text-sm text-muted">No verified evidence was returned.</p>}
      </div>
      {warnings.length > 0 && <Banner tone="warning" title="Needs review" className="mt-5">
        <ul className="list-disc pl-5 text-sm leading-6">{warnings.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}</ul>
      </Banner>}
      <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-line pt-5">
        <Button type="button" variant="secondary" onClick={onBack}>Back to upload</Button>
        <Button type="button" variant="primary" onClick={onContinue}>{analysis.verdict === "appeal" ? "Continue to appeal" : "View next steps"}</Button>
      </div>
    </Card>
  );
}

function Appeal({ analysis, draft, letter, checked, loading, copied, onDraft, onLetter, onToggle, onCopy, onBack }: {
  analysis: Analysis; draft: Draft | null; letter: string; checked: number[]; loading: boolean; copied: string;
  onDraft: () => void; onLetter: (value: string) => void; onToggle: (index: number) => void; onCopy: () => void; onBack: () => void;
}) {
  const checklist = draft?.checklist ?? [];
  const needsEscalation = analysis.confidence === "low" || analysis.verdict === "human_review";
  const ready = !!draft?.letter && checklist.length > 0 && checklist.every((_, index) => checked.includes(index));
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.85fr)]">
      <Card className="min-w-0 px-5 py-6 sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-accent">Step 3 · Appeal</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-ink">Appeal letter</h2>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onBack}>Back to review</Button>
            {needsEscalation ? null : <Button type="button" variant="primary" onClick={onDraft} loading={loading}>{loading ? "Drafting…" : draft ? "Redraft letter" : "Draft appeal"}</Button>}
          </div>
        </div>
        {needsEscalation && <Banner tone="warning" className="mt-4 text-sm font-semibold">Not sure, escalate to a specialist before drafting.</Banner>}
        {draft?.nextSteps && <Banner tone="warning" className="mt-4 text-sm leading-6">{draft.nextSteps}</Banner>}
        {draft?.letter ? <>
          <label htmlFor="appeal-letter" className="mt-5 block text-sm font-semibold text-ink">Editable letter</label>
          <textarea id="appeal-letter" value={letter} onChange={(event) => onLetter(event.target.value)} rows={18}
            className="mt-2 block w-full resize-y rounded-lg border border-line bg-surface p-4 text-sm leading-6 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2" />
        </> : !draft?.nextSteps && !needsEscalation && <p className="mt-5 rounded-lg border border-dashed border-line bg-surface-muted p-5 text-sm leading-6 text-muted">Draft the letter from the reviewed analysis. You can edit it before copying.</p>}
      </Card>

      <div className="space-y-4">
        <Card className="px-5 py-5 sm:px-6">
          <h3 className="text-base font-semibold text-ink">Checklist</h3>
          {checklist.length ? <ul className="mt-4 space-y-3">
            {checklist.map((item, index) => <li key={`${index}-${item}`}>
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-ink">
                <input type="checkbox" checked={checked.includes(index)} onChange={() => onToggle(index)} className="mt-0.5 size-4 accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" />
                <span>{item}</span>
              </label>
            </li>)}
          </ul> : <p className="mt-3 text-sm leading-6 text-muted">The checklist appears after the draft request.</p>}
          <div className="mt-5 border-t border-line pt-4">
            <Button type="button" variant="primary" onClick={onCopy} disabled={!ready}>Copy letter</Button>
            <p className="mt-2 text-xs leading-5 text-muted" aria-live="polite">
              {copied || (draft?.letter ? "Complete every checklist item to enable copying." : "A letter is required before it can be copied.")}
            </p>
          </div>
        </Card>
        {draft?.uncertainties && draft.uncertainties.length > 0 && <Banner tone="warning" title="Uncertainties">
          <ul className="list-disc pl-5 text-sm leading-6">{draft.uncertainties.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}</ul>
        </Banner>}
      </div>
    </div>
  );
}

export default function Home() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [furthestStep, setFurthestStep] = useState<1 | 2 | 3>(1);
  const [files, setFiles] = useState<Files>({ denial: null, policy: null, notes: null });
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [letter, setLetter] = useState("");
  const [checked, setChecked] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const updateFile = (doc: Doc, file: File | null) => {
    setFiles((current) => ({ ...current, [doc]: file }));
    setAnalysis(null); setDraft(null); setLetter(""); setChecked([]); setError("");
    setStep(1); setFurthestStep(1);
  };

  const loadSample = async (sample: string) => {
    try {
      const names = ["denial.pdf", "policy.pdf", "notes.pdf"];
      const loaded = await Promise.all(names.map(async (name) => {
        const response = await fetch(`/samples/${sample}/${name}`);
        if (!response.ok) throw new Error(`Could not load ${name}.`);
        return new File([await response.blob()], name, { type: "application/pdf" });
      }));
      setFiles({ denial: loaded[0], policy: loaded[1], notes: loaded[2] });
      setAnalysis(null); setDraft(null); setLetter(""); setChecked([]); setError("");
      setStep(1); setFurthestStep(1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load sample PDFs."); }
  };

  const analyze = async () => {
    if (!files.denial || !files.policy) return;
    setLoading(true); setError(""); setDraft(null); setLetter(""); setChecked([]);
    try {
      const form = new FormData();
      form.append("denial", files.denial); form.append("policy", files.policy);
      if (files.notes) form.append("notes", files.notes);
      const response = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error === "unreadable" ? "This document looks scanned, please upload a text-based PDF." :
          data.error === "too_large" ? "Each PDF must be 10 MB or smaller." : "We couldn't complete the analysis. Please try again.");
        return;
      }
      setAnalysis(data.result as Analysis);
      setStep(2); setFurthestStep((current) => current < 2 ? 2 : current);
    } catch { setError("We couldn't complete the analysis. Please try again."); }
    finally { setLoading(false); }
  };

  const draftAppeal = async () => {
    if (!analysis) return;
    setDrafting(true); setError(""); setCopied(""); setChecked([]);
    try {
      const response = await fetch("/api/draft", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(analysis),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Drafting failed.");
      setDraft(data as Draft); setLetter(data.letter ?? "");
    } catch { setError("We couldn't draft the appeal. Please try again."); }
    finally { setDrafting(false); }
  };

  const toggleCheck = (index: number) => setChecked((current) =>
    current.includes(index) ? current.filter((value) => value !== index) : [...current, index]);
  const copyLetter = async () => {
    try { await navigator.clipboard.writeText(letter); setCopied("Copied to clipboard."); }
    catch { setCopied("Clipboard access is unavailable in this browser."); }
  };

  const steps = [
    { id: 1 as const, label: "Upload" },
    { id: 2 as const, label: "Review" },
    { id: 3 as const, label: "Appeal" },
  ];
  const visitable = (target: 1 | 2 | 3) => target === 1 || (target === 2 && !!analysis) || (target === 3 && furthestStep >= 3);
  const completed = (target: 1 | 2 | 3) => target === 1 ? !!analysis : target === 2 ? !!analysis : !!draft;
  const continueToAppeal = () => {
    setStep(3);
    setFurthestStep(3);
  };

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg bg-accent text-sm font-black text-accent-ink">CR</span>
            <div><p className="text-sm font-bold tracking-wide">CLAIM RESCUE</p><p className="text-xs text-muted">Billing appeal workspace</p></div>
          </div>
          <Badge className="hidden sm:inline-flex">Document review</Badge>
        </div>
      </header>
      <div className="mx-auto max-w-[1100px] px-4 py-7 sm:px-8 sm:py-10">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-muted">Claim file</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-ink">Appeal workspace</h1>
        </div>
        <nav aria-label="Appeal workflow" className="mb-5">
          <ol className="grid grid-cols-3 rounded-xl border border-line bg-surface p-1">
            {steps.map((item) => {
              const active = step === item.id;
              const done = completed(item.id);
              return <li key={item.id}>
                <button type="button" disabled={!visitable(item.id)} aria-current={active ? "step" : undefined}
                  onClick={() => setStep(item.id)}
                  className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-45 sm:gap-3 ${active ? "bg-surface-muted text-accent" : "text-muted hover:bg-surface-muted hover:text-ink"}`}>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs ${active || done ? "border-accent text-accent" : "border-line text-muted"}`}>{done && !active ? "✓" : item.id}</span>
                  <span>{item.label}</span>
                  {done && !active && <span className="sr-only">completed</span>}
                </button>
              </li>;
            })}
          </ol>
        </nav>
        <Banner tone="info" className="mb-5 text-sm font-medium">AI-assisted draft. A human must review before sending.</Banner>
        {error && <Banner tone="danger" className="mb-5">{error}</Banner>}
        {step === 1 && <Upload files={files} loading={loading} onFile={updateFile} onSample={loadSample} onAnalyze={analyze} />}
        {step === 2 && analysis && <Results analysis={analysis} onBack={() => setStep(1)} onContinue={continueToAppeal} />}
        {step === 3 && analysis && <Appeal analysis={analysis} draft={draft} letter={letter} checked={checked} loading={drafting} copied={copied}
          onDraft={draftAppeal} onLetter={setLetter} onToggle={toggleCheck} onCopy={copyLetter} onBack={() => setStep(2)} />}
      </div>
    </main>
  );
}
