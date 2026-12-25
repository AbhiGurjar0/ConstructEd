import { afterEach, beforeEach, describe, expect, it } from "vitest";

type MistakeBody = {
  source?: string;
  misunderstanding?: string;
  tip?: string;
  replayStep?: number;
  error?: string;
};

function requestWith(body: unknown, ip: string): Request {
  return new Request("http://localhost/api/ai/mistake", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function callRoute(body: unknown, ip: string): Promise<{ status: number; json: MistakeBody }> {
  const { POST } = await import("./route");
  const response = await POST(requestWith(body, ip));
  return { status: response.status, json: (await response.json()) as MistakeBody };
}

describe("POST /api/ai/mistake", () => {
  const originalKey = process.env.LLM_API_KEY;

  beforeEach(() => {
    delete process.env.LLM_API_KEY;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = originalKey;
  });

  it("rejects invalid bodies and missing fields", async () => {
    expect((await callRoute("not json", "192.0.2.1")).status).toBe(400);
    expect((await callRoute({ topic: "factorial" }, "192.0.2.2")).status).toBe(400);
    expect((await callRoute({ topic: "factorial", stepIndex: 1.5 }, "192.0.2.3")).status).toBe(400);
  });

  it("returns 404 for unknown lessons and 400 for out-of-range steps", async () => {
    expect((await callRoute({ topic: "nope", stepIndex: 0 }, "192.0.2.4")).status).toBe(404);
    expect((await callRoute({ topic: "factorial", stepIndex: 99 }, "192.0.2.5")).status).toBe(400);
    expect((await callRoute({ topic: "factorial", stepIndex: -1 }, "192.0.2.6")).status).toBe(400);
  });

  it("returns a grounded heuristic hint when no LLM key is set", async () => {
    const result = await callRoute({ topic: "factorial", stepIndex: 3 }, "192.0.2.7");
    expect(result.status).toBe(200);
    expect(result.json.source).toBe("heuristic");
    expect(result.json.misunderstanding).toMatch(/deepest active call/);
    expect(result.json.replayStep).toBe(3);
    expect(result.json.tip?.length).toBeGreaterThan(5);
  });
});
