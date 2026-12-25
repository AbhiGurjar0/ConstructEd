import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { listGeneratedTopics, loadLesson } from "@/lib/lesson/load";
import { saveGeneratedLesson } from "@/lib/lesson/store";
import type { ChatMessage } from "./llm";
import { resetRateLimits } from "./rate-limit";
import { resolveConcept, validateGeneratedLesson } from "./resolve";

/** A valid AI-style "any concept" lesson. reviewStatus is wrong on purpose. */
function aiLesson(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: "1",
    topic: "how-a-bill-becomes-a-law",
    title: "How a bill becomes a law",
    summary: "A bill moves through a series of steps before it becomes a law.",
    keywords: ["bill", "law", "lawmaking", "parliament", "congress"],
    category: "civics",
    difficulty: "beginner",
    reviewStatus: "reviewed",
    components: ["blocks", "tree", "tokens", "stack"],
    chapters: [
      {
        title: "The idea",
        text: "A proposed law starts life as a written bill.",
        focusComponent: "blocks",
      },
      {
        title: "The steps",
        text: "The bill is debated and voted on, then passed to the next chamber.",
        focusComponent: "tree",
      },
      {
        title: "Becoming law",
        text: "After approval, the bill is signed and becomes law.",
        focusComponent: "tokens",
      },
    ],
    trace: [
      {
        type: "call",
        id: 1,
        parent: null,
        name: "Draft a bill",
        args: [],
        description: "A bill is written and introduced.",
      },
      {
        type: "call",
        id: 2,
        parent: 1,
        name: "Vote in chamber",
        args: [],
        description: "Members debate and vote on the bill.",
      },
      {
        type: "return",
        id: 2,
        value: "passed",
        description: "The bill passes the vote.",
      },
      {
        type: "return",
        id: 1,
        value: "law",
        description: "After signing, the bill becomes law.",
      },
    ],
    ...overrides,
  };
}

function fakeLlm(responses: Array<unknown | Error>, calls?: { messages: ChatMessage[][] }) {
  let index = 0;
  return async (messages: ChatMessage[]): Promise<unknown> => {
    calls?.messages.push(messages);
    const next = responses[Math.min(index, responses.length - 1)];
    index += 1;
    if (next instanceof Error) throw next;
    return next;
  };
}

describe("validateGeneratedLesson", () => {
  it("forces reviewStatus to ai-generated and accepts a general lesson", () => {
    const result = validateGeneratedLesson(aiLesson());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lesson.reviewStatus).toBe("ai-generated");
    expect(result.lesson.input).toBeUndefined();
    expect(result.lesson.components).toEqual(["blocks", "tree", "tokens", "stack"]);
  });

  it("rejects non-objects and incomplete lessons", () => {
    expect(validateGeneratedLesson(null).ok).toBe(false);
    expect(validateGeneratedLesson("lesson").ok).toBe(false);
    expect(validateGeneratedLesson([]).ok).toBe(false);
    expect(validateGeneratedLesson({ version: "1" }).ok).toBe(false);
  });

  it("rejects lessons using components outside the five general parts", () => {
    const result = validateGeneratedLesson(aiLesson({ components: ["blocks", "callTree"] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/five general parts/);
    expect(result.errors[0]).toMatch(/callTree/);
  });

  it("rejects an invalid trace (return of an unknown call)", () => {
    const result = validateGeneratedLesson(
      aiLesson({
        trace: [
          {
            type: "return",
            id: 7,
            value: "x",
            description: "This call never started.",
          },
        ],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.join(" ")).toMatch(/unknown call 7/);
  });
});

describe("resolveConcept", () => {
  let dir: string;
  let previousDir: string | undefined;
  let rateCounter = 0;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "concepted-ai-"));
    previousDir = process.env.CONCEPT3D_GENERATED_DIR;
    process.env.CONCEPT3D_GENERATED_DIR = dir;
    resetRateLimits();
    rateCounter += 1;
  });

  afterEach(() => {
    if (previousDir === undefined) delete process.env.CONCEPT3D_GENERATED_DIR;
    else process.env.CONCEPT3D_GENERATED_DIR = previousDir;
    rmSync(dir, { recursive: true, force: true });
  });

  function key(): string {
    return `test-key-${rateCounter}-${Math.random()}`;
  }

  it("returns a saved verified lesson without calling the LLM", async () => {
    let called = false;
    const result = await resolveConcept({
      query: "How does recursion work?",
      llm: async () => {
        called = true;
        return aiLesson();
      },
      rateLimitKey: key(),
    });
    expect(called).toBe(false);
    expect(result.status).toBe(200);
    expect(result.body.kind).toBe("saved");
    if (result.body.kind === "saved") expect(result.body.topic).toBe("factorial");
  });

  it("rejects empty and overlong queries", async () => {
    const empty = await resolveConcept({ query: "  ", llm: null, rateLimitKey: key() });
    expect(empty.status).toBe(400);
    expect(empty.body.kind).toBe("error");

    const long = await resolveConcept({
      query: "x".repeat(301),
      llm: null,
      rateLimitKey: key(),
    });
    expect(long.status).toBe(400);
  });

  it("returns a friendly unavailable response when no LLM is configured", async () => {
    const result = await resolveConcept({
      query: "How does a bill become a law?",
      llm: null,
      rateLimitKey: key(),
    });
    expect(result.status).toBe(200);
    expect(result.body.kind).toBe("unavailable");
    if (result.body.kind !== "unavailable") return;
    expect(result.body.message).toMatch(/LLM_API_KEY/);
    expect(result.body.suggestions).toHaveLength(3);
    expect(readdirSync(dir)).toEqual([]);
  });

  it("generates, validates and saves a new AI lesson", async () => {
    const result = await resolveConcept({
      query: "How does a bill become a law?",
      llm: fakeLlm([aiLesson()]),
      rateLimitKey: key(),
    });
    expect(result.status).toBe(200);
    expect(result.body.kind).toBe("generated");
    if (result.body.kind !== "generated") return;

    expect(result.body.topic).toBe("how-a-bill-becomes-a-law");
    expect(result.body.lesson.reviewStatus).toBe("ai-generated");
    expect(readdirSync(dir)).toContain("how-a-bill-becomes-a-law.json");

    const loaded = loadLesson("how-a-bill-becomes-a-law");
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.lesson.reviewStatus).toBe("ai-generated");
      expect(loaded.lesson.title).toBe("How a bill becomes a law");
      expect(loaded.lesson.keywords).toContain("lawmaking");
    }
    expect(listGeneratedTopics()).toContain("how-a-bill-becomes-a-law");
  });

  it("finds a previously generated lesson on the next call without calling the LLM again", async () => {
    const first = await resolveConcept({
      query: "How does a bill become a law?",
      llm: fakeLlm([aiLesson()]),
      rateLimitKey: key(),
    });
    expect(first.body.kind).toBe("generated");

    let called = false;
    const second = await resolveConcept({
      query: "How does a bill become a law?",
      llm: async () => {
        called = true;
        throw new Error("should not be called");
      },
      rateLimitKey: key(),
    });
    expect(called).toBe(false);
    expect(second.body.kind).toBe("saved");
    if (second.body.kind === "saved") {
      expect(second.body.topic).toBe("how-a-bill-becomes-a-law");
    }
  });

  it("repairs one invalid AI response before saving", async () => {
    const calls: { messages: ChatMessage[][] } = { messages: [] };
    const invalid = aiLesson({
      trace: [
        { type: "return", id: 9, value: "x", description: "Unknown call returns a value." },
      ],
    });
    const result = await resolveConcept({
      query: "How does a bill become a law?",
      llm: fakeLlm([invalid, aiLesson()], calls),
      rateLimitKey: key(),
    });
    expect(calls.messages).toHaveLength(2);
    expect(calls.messages[1][1].content).toMatch(/unknown call 9/);
    expect(result.body.kind).toBe("generated");
  });

  it("returns unavailable when both the first and repaired lessons are invalid", async () => {
    const invalid = aiLesson({ components: ["callTree", "blocks"] });
    const result = await resolveConcept({
      query: "How does a bill become a law?",
      llm: fakeLlm([invalid, invalid]),
      rateLimitKey: key(),
    });
    expect(result.body.kind).toBe("unavailable");
    expect(readdirSync(dir)).toEqual([]);
  });

  it("returns unavailable when the LLM throws", async () => {
    const result = await resolveConcept({
      query: "How does a bill become a law?",
      llm: fakeLlm([new Error("network down")]),
      rateLimitKey: key(),
    });
    expect(result.status).toBe(200);
    expect(result.body.kind).toBe("unavailable");
    if (result.body.kind === "unavailable") {
      expect(result.body.message).toMatch(/unavailable/i);
    }
  });

  it("rate-limits repeated new-lesson requests", async () => {
    const now = 1_000_000;
    const limitKey = key();
    for (let attempt = 1; attempt <= 5; attempt++) {
      const allowed = await resolveConcept({
        query: `Concept number ${attempt}`,
        llm: null,
        rateLimitKey: limitKey,
        now,
      });
      expect(allowed.status).toBe(200);
    }
    const blocked = await resolveConcept({
      query: "Concept number 6",
      llm: null,
      rateLimitKey: limitKey,
      now,
    });
    expect(blocked.status).toBe(429);
    expect(blocked.body.kind).toBe("error");
    if (blocked.body.kind === "error") {
      expect(blocked.body.message).toMatch(/Too many new lessons/);
      expect(blocked.body.suggestions).toHaveLength(3);
    }

    // A different client is not blocked.
    const otherClient = await resolveConcept({
      query: "Concept number 7",
      llm: null,
      rateLimitKey: key(),
      now,
    });
    expect(otherClient.status).toBe(200);
  });

  it("adds a suffix instead of overwriting an existing topic", async () => {
    const existing = validateGeneratedLesson(aiLesson());
    if (!existing.ok) throw new Error(existing.errors.join("; "));
    saveGeneratedLesson(existing.lesson);

    const result = await resolveConcept({
      query: "Explain the legislative process",
      llm: fakeLlm([aiLesson()]),
      rateLimitKey: key(),
    });
    expect(result.body.kind).toBe("generated");
    if (result.body.kind !== "generated") return;
    expect(result.body.topic).toBe("how-a-bill-becomes-a-law-2");
    expect(loadLesson("how-a-bill-becomes-a-law-2").ok).toBe(true);
    expect(loadLesson("how-a-bill-becomes-a-law").ok).toBe(true);
  });

  it("uses the configured LLM env when no llm is injected", async () => {
    const result = await resolveConcept({
      query: "How does a bill become a law?",
      env: {},
      rateLimitKey: key(),
    });
    expect(result.body.kind).toBe("unavailable");
  });
});
