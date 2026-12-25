import { afterEach, beforeEach, describe, expect, it } from "vitest";

type Body = {
  kind: string;
  topic?: string;
  lesson?: { topic: string; reviewStatus: string; components: string[]; trace: unknown[] };
  message?: string;
  suggestions?: unknown[];
};

function requestWith(query: unknown, ip = "203.0.113.10"): Request {
  return new Request("http://localhost/api/lessons/resolve", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ query }),
  });
}

async function callRoute(query: unknown, ip?: string): Promise<{ status: number; json: Body }> {
  const { POST } = await import("./route");
  const response = await POST(requestWith(query, ip));
  return { status: response.status, json: (await response.json()) as Body };
}

describe("POST /api/lessons/resolve", () => {
  const originalKey = process.env.LLM_API_KEY;

  beforeEach(() => {
    delete process.env.LLM_API_KEY;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = originalKey;
  });

  it("rejects invalid JSON bodies and empty queries", async () => {
    const { POST } = await import("./route");
    const badBody = await POST(
      new Request("http://localhost/api/lessons/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "not json",
      }),
    );
    expect(badBody.status).toBe(400);

    const empty = await callRoute("   ", "203.0.113.11");
    expect(empty.status).toBe(400);
    expect(empty.json.kind).toBe("error");
  });

  it("returns saved lessons without calling the LLM", async () => {
    const result = await callRoute("How does recursion work?", "203.0.113.12");
    expect(result.status).toBe(200);
    expect(result.json.kind).toBe("saved");
    expect(result.json.topic).toBe("factorial");
    expect(result.json.lesson?.reviewStatus).toBe("reviewed");
  });

  it("returns a friendly unavailable response when no LLM key is set", async () => {
    const result = await callRoute("How does photosynthesis work?", "203.0.113.13");
    expect(result.status).toBe(200);
    expect(result.json.kind).toBe("unavailable");
    expect(result.json.message).toMatch(/LLM_API_KEY/);
    expect(result.json.suggestions).toHaveLength(3);
  });
});
