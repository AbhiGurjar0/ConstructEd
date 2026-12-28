import { afterEach, beforeEach, describe, expect, it } from "vitest";

type AskBody = {
  source?: string;
  answer?: string;
  label?: string;
  error?: string;
};

function requestWith(body: unknown, ip: string): Request {
  return new Request("http://localhost/api/ai/ask", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function callRoute(body: unknown, ip: string): Promise<{ status: number; json: AskBody }> {
  const { POST } = await import("./route");
  const response = await POST(requestWith(body, ip));
  return { status: response.status, json: (await response.json()) as AskBody };
}

describe("POST /api/ai/ask", () => {
  const originalKey = process.env.LLM_API_KEY;

  beforeEach(() => {
    delete process.env.LLM_API_KEY;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = originalKey;
  });

  const valid = {
    topic: "factorial",
    stepIndex: 1,
    pick: { kind: "call", id: 2 },
    question: "Why is fact(2) here?",
  };

  it("rejects invalid bodies, questions and picks", async () => {
    expect((await callRoute("not json", "198.51.100.1")).status).toBe(400);
    expect((await callRoute({ ...valid, question: "  " }, "198.51.100.2")).status).toBe(400);
    expect((await callRoute({ ...valid, pick: { kind: "call", id: 0 } }, "198.51.100.3")).status).toBe(400);
    expect((await callRoute({ ...valid, stepIndex: 1.5 }, "198.51.100.4")).status).toBe(400);
  });

  it("returns 404 for unknown lessons and 400 for out-of-range steps", async () => {
    expect((await callRoute({ ...valid, topic: "nope" }, "198.51.100.5")).status).toBe(404);
    expect((await callRoute({ ...valid, stepIndex: 99 }, "198.51.100.6")).status).toBe(400);
  });

  it("returns a grounded trace answer when no LLM key is set", async () => {
    const result = await callRoute(valid, "198.51.100.7");
    expect(result.status).toBe(200);
    expect(result.json.source).toBe("trace");
    expect(result.json.label).toBe("fact(2)");
    expect(result.json.answer).toContain("started at step 2 by fact(3)");
    expect(result.json.answer).toContain("fact(2) is called.");
  });

  it("uses the visible step number and line when following a walkthrough", async () => {
    const result = await callRoute(
      { ...valid, walkthrough: true, stepIndex: 5 },
      "198.51.100.9",
    );
    expect(result.json.answer).toContain("started at step 5 by fact(3)");
    expect(result.json.answer).toContain("Here n is 2");
  });

  it("returns 400 when the selected item is not on screen", async () => {
    const result = await callRoute(
      { ...valid, stepIndex: 0, pick: { kind: "call", id: 3 } },
      "198.51.100.8",
    );
    expect(result.status).toBe(400);
    expect(result.json.error).toMatch(/not visible/);
  });
});
