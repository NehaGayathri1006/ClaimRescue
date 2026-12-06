import { analyze, type Doc } from "@/lib/analyze";
import { extractPages, isReadable } from "@/lib/pdf";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const form = await request.formData();
  const pages: Partial<Record<Doc, string[]>> = {};
  for (const doc of ["denial", "policy", "notes"] as const) {
    const file = form.get(doc);
    if (file === null) continue;
    if (!(file instanceof File)) return Response.json({ error: "unreadable", doc }, { status: 422 });
    if (file.size > MAX_FILE_BYTES) return Response.json({ error: "too_large", doc }, { status: 413 });
    try {
      const extracted = await extractPages(file);
      if (!isReadable(extracted)) return Response.json({ error: "unreadable", doc }, { status: 422 });
      pages[doc] = extracted;
    } catch { return Response.json({ error: "unreadable", doc }, { status: 422 }); }
  }
  try {
    const { result, pages: extracted } = await analyze(pages);
    return Response.json({ result, pages: extracted });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis service failed.";
    return Response.json({ error: message }, { status: message.includes("ANTHROPIC_API_KEY") ? 500 : 502 });
  }
}