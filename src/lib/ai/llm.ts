export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** Injected LLM function: takes chat messages, returns parsed JSON (or throws). */
export type LessonLlm = (messages: ChatMessage[]) => Promise<unknown>;

export type LlmEnv = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

/** Read LLM settings from the environment. Returns null when no key is configured. */
export function readLlmEnv(env: Record<string, string | undefined> = process.env): LlmEnv | null {
  const apiKey = (env.LLM_API_KEY ?? "").trim();
  if (!apiKey) return null;
  const baseUrl = (env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = (env.LLM_MODEL ?? "gpt-4o-mini").trim() || "gpt-4o-mini";
  return { apiKey, baseUrl, model };
}

function stripJsonFences(content: string): string {
  const trimmed = content.trim();
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

/**
 * One OpenAI-compatible chat completion that must return a JSON object.
 * The API key is only ever read here, server-side.
 */
export async function callLlmJson(
  config: LlmEnv,
  messages: ChatMessage[],
  options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<unknown> {
  const timeoutMs = options.timeoutMs ?? 25_000;
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = "";
      try {
        detail = (await response.text()).slice(0, 200);
      } catch {
        // ignore body read errors
      }
      throw new Error(`LLM request failed (${response.status})${detail ? `: ${detail}` : ""}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("The LLM returned an empty response.");
    }
    try {
      return JSON.parse(stripJsonFences(content));
    } catch {
      throw new Error("The LLM returned text that is not valid JSON.");
    }
  } finally {
    clearTimeout(timer);
  }
}
