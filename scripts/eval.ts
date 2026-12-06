import { loadEnvConfig } from "@next/env";
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { analyze, type Pages } from "../lib/analyze";
import { extractPages } from "../lib/pdf";

type Expected = { denialReason: string; policyClause: string; policyPage?: number; verdict: string };
type Row = {
  case: string; denialReason: boolean; policyClause: boolean; verdict: boolean;
  hallucinatedQuotesDropped: number; error?: string;
};

async function main() {
const root = process.cwd();
loadEnvConfig(root);
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const samples = join(root, "samples");
const folders = (await readdir(samples, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory() && existsSync(join(samples, entry.name, "expected.json")))
  .map((entry) => entry.name).sort();
const rows: Row[] = [];

for (const name of folders) {
  try {
    const folder = join(samples, name);
    const expected = JSON.parse(await readFile(join(folder, "expected.json"), "utf8")) as Expected;
    const pages: Partial<Pages> = {};
    for (const doc of ["denial", "policy", "notes"] as const) {
      const path = join(folder, `${doc}.pdf`);
      if (!existsSync(path)) continue;
      const file = new File([new Uint8Array(await readFile(path))], `${doc}.pdf`, { type: "application/pdf" });
      pages[doc] = await extractPages(file);
    }
    const { result, droppedEvidence } = await analyze(pages);
    rows.push({
      case: name,
      denialReason: normalize(result.claim.reason).includes(normalize(expected.denialReason)),
      policyClause: result.policyEvidence.some((item) => item.doc === "policy" &&
        (expected.policyPage === undefined || item.page === expected.policyPage) &&
        normalize(item.quote).includes(normalize(expected.policyClause))),
      verdict: result.verdict === expected.verdict,
      hallucinatedQuotesDropped: droppedEvidence,
    });
  } catch (error) {
    rows.push({ case: name, denialReason: false, policyClause: false, verdict: false,
      hallucinatedQuotesDropped: 0, error: error instanceof Error ? error.message : String(error) });
  }
}

const evaluated = rows.filter((row) => !row.error);
const count = (key: "denialReason" | "policyClause" | "verdict") => evaluated.filter((row) => row[key]).length;
const summary = `Right denial reason: ${count("denialReason")}/${evaluated.length}, Right clause: ${count("policyClause")}/${evaluated.length}, Right verdict: ${count("verdict")}/${evaluated.length}, Hallucinated quotes: ${rows.reduce((sum, row) => sum + row.hallucinatedQuotesDropped, 0)}`;
console.table(rows.map((row) => ({
  Case: row.case, "Denial reason": row.error ? "ERROR" : row.denialReason ? "PASS" : "FAIL",
  "Policy clause": row.error ? "ERROR" : row.policyClause ? "PASS" : "FAIL",
  Verdict: row.error ? "ERROR" : row.verdict ? "PASS" : "FAIL",
  "Dropped quotes": row.hallucinatedQuotesDropped, Error: row.error ?? "",
})));
console.log(summary);
await writeFile(join(root, "eval-results.json"), JSON.stringify({ results: rows, summary }, null, 2));
if (evaluated.length !== rows.length || evaluated.some((row) => !row.denialReason || !row.policyClause || !row.verdict)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});