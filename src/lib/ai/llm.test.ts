import { describe, expect, it } from "vitest";
import { callLlmJson, readLlmEnv } from "./llm";
import { buildLessonMessages, buildRepairMessages, GENERAL_COMPONENTS } from "./prompt";
import { checkRateLimit, resetRateLimits } from "./rate-limit";

describe("readLlmEnv", () => {
  it("returns null without a key", () => {
    expect(readLlmEnv({})).toBeNull();
    expect(readLlmEnv({ LLM_API_KEY: "   " })).toBeNull();
  });

  it("uses defaults and trims custom values", () => {
    expect(readLlmEnv({ LLM_API_KEY: "secret" })).toEqual({
      apiKey: "secret",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
    });
    expect(
      readLlmEnv({
        LLM_API_KEY: "secret",
        LLM_BASE_URL: "https://llm.example.com/v1///",
        LLM_MODEL: " custom-model ",
      }),
    ).toEqual({
      apiKey: "secret",
      baseUrl: "https://llm.example.com/v1",
      model: "custom-model",
    });
  });
});

describe("callLlmJson", () => {
  const config = { apiKey: "test-key", baseUrl: "https://llm.example.com/v1", model: "m" };

  function response(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  }

  it("posts chat messages and parses the JSON content", async () => {
    const captured: { url?: string; init?: RequestInit } = {};
    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      captured.url = String(url);
      captured.init = init;
      return response({
        choices: [{ message: { content: '{"ok":true}' } }],
      });
    }) as typeof fetch;

    const result = await callLlmJson(
      config,
      [{ role: "user", content: "hi" }],
      { fetchImpl },
    );
    expect(result).toEqual({ ok: true });
    expect(captured.url).toBe("https://llm.example.com/v1/chat/completions");
    expect(captured.init?.method).toBe("POST");
    const headers = captured.init?.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");
    const body = JSON.parse(String(captured.init?.body)) as {
      model: string;
      response_format: { type: string };
    };
    expect(body.model).toBe("m");
    expect(body.response_format.type).toBe("json_object");
  });

  it("strips markdown code fences around JSON", async () => {
    const fetchImpl = (async () =>
      response({
        choices: [{ message: { content: '```json\n{"answer": 42}\n```' } }],
      })) as typeof fetch;
    await expect(callLlmJson(config, [], { fetchImpl })).resolves.toEqual({ answer: 42 });
  });

  it("throws clear errors for HTTP failures, empty content and bad JSON", async () => {
    const failing = (async () => response({ error: "bad" }, 401)) as typeof fetch;
    await expect(callLlmJson(config, [], { fetchImpl: failing })).rejects.toThrow(
      /LLM request failed \(401\)/,
    );

    const empty = (async () => response({ choices: [] })) as typeof fetch;
    await expect(callLlmJson(config, [], { fetchImpl: empty })).rejects.toThrow(/empty response/);

    const badJson = (async () =>
      response({ choices: [{ message: { content: "not json" } }] })) as typeof fetch;
    await expect(callLlmJson(config, [], { fetchImpl: badJson })).rejects.toThrow(
      /not valid JSON/,
    );
  });
});

describe("lesson prompts", () => {
  it("lists the five general parts and includes the learner's question", () => {
    expect(GENERAL_COMPONENTS).toEqual(["blocks", "stack", "tree", "arrows", "tokens"]);
    const messages = buildLessonMessages("How does a bill become a law?");
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("system");
    expect(messages[0].content).toMatch(/blocks, stack, tree, arrows, tokens/);
    expect(messages[1].content).toContain("How does a bill become a law?");
    expect(messages[1].content).toContain("ai-generated");
  });

  it("includes previous response and validation errors in a repair prompt", () => {
    const repair = buildRepairMessages(
      "How does a bill become a law?",
      { topic: "bad" },
      ["trace.0.id: unknown call 9"],
    );
    expect(repair).toHaveLength(2);
    expect(repair[1].content).toContain("unknown call 9");
    expect(repair[1].content).toContain('{"topic":"bad"}');
  });
});

describe("checkRateLimit", () => {
  it("allows up to the limit inside the window, then reports retry time", () => {
    resetRateLimits();
    const key = "rate-unit-test";
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit(key, 3, 60_000, 1_000 + i).allowed).toBe(true);
    }
    const blocked = checkRateLimit(key, 3, 60_000, 2_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(59);

    // After the window passes, requests are allowed again.
    expect(checkRateLimit(key, 3, 60_000, 61_100).allowed).toBe(true);
  });
});
