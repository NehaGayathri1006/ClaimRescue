import { extractText } from "unpdf";

export async function extractPages(file: File): Promise<string[]> {
  const { text } = await extractText(new Uint8Array(await file.arrayBuffer()));
  return Array.isArray(text) ? text : [text];
}

export function isReadable(pages: string[]): boolean {
  return pages.join("").trim().length >= 200;
}