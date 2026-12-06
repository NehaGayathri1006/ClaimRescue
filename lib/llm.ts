const MODEL = "gemini-3.5-flash-lite";
const RETRY_DELAY_MS = 1_000;
const RATE_LIMIT_DELAY_MS = 20_000;

export class RateLimitError extends Error {
  constructor() {
    super("The AI service is rate limited.");
    this.name = "RateLimitError";
  }
}

export async function requestJson<T>(prompt: string, maxTokens = 3000, retryRateLimit = true): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  let retryPrompt = prompt;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: retryPrompt }] }],
          generationConfig: { maxOutputTokens: maxTokens, responseMimeType: "application/json", temperature: 0 },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) {
        if (response.status === 429 && !retryRateLimit) throw new RateLimitError();
        if (response.status === 429 && attempt === 1) throw new RateLimitError();
        if (attempt === 1) throw new Error("The AI service is temporarily unavailable. Please try again.");
        await new Promise((resolve) => setTimeout(resolve, response.status === 429 ? RATE_LIMIT_DELAY_MS : RETRY_DELAY_MS));
        continue;
      }
      const payload = await response.json();
      const text = payload.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("");
      try { return JSON.parse(text ?? "") as T; } catch {
        retryPrompt = `${prompt}\nReturn valid JSON only; the previous response was invalid.`;
        if (attempt === 1) throw new Error("Invalid JSON response.");
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    } catch (error) {
      if (error instanceof RateLimitError) throw error;
      if (attempt === 1) throw new Error("The AI service is temporarily unavailable. Please try again.");
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
  throw new Error("The AI service is temporarily unavailable. Please try again.");
}