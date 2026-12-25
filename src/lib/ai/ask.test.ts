import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import { AskPickSchema, answerAboutMoment, buildAskContext } from "./ask";

function load(topic: string): Lesson {
  const loaded = loadLesson(topic);
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  return loaded.lesson;
}

const factorial = load("factorial");
const binary = load("binary-search");
const queue = load("queue-ticket-counter");

describe("buildAskContext — call blocks", () => {
  it("explains a visible call using its parent, start step and status", () => {
    const context = buildAskContext(factorial, 1, { kind: "call", id: 2 });
    expect(context.ok).toBe(true);
    if (!context.ok) return;
    expect(context.label).toBe("fact(2)");
    expect(context.details).toContain("Parent: fact(3)");
    expect(context.details).toContain("Started at step 2");
    expect(context.details).toContain("Status at step 2: active");
    expect(context.details).toContain(factorial.trace[1].description);
    expect(context.traceAnswer).toContain("started at step 2 by fact(3)");
    expect(context.traceAnswer).toContain(factorial.trace[1].description);
  });

  it("marks the base case and returned value at later steps", () => {
    const context = buildAskContext(factorial, 4, { kind: "call", id: 3 });
    expect(context.ok).toBe(true);
    if (!context.ok) return;
    expect(context.details).toContain("base case (done)");
    expect(context.details).toContain("Value: 1");
  });

  it("rejects blocks that are not visible at the step", () => {
    const notStarted = buildAskContext(factorial, 0, { kind: "call", id: 2 });
    expect(notStarted.ok).toBe(false);
    if (!notStarted.ok) expect(notStarted.error).toMatch(/not visible/);

    const unknown = buildAskContext(factorial, 5, { kind: "call", id: 99 });
    expect(unknown.ok).toBe(false);
  });
});

describe("buildAskContext — array cells", () => {
  it("explains the cell being checked with its pointers", () => {
    const context = buildAskContext(binary, 3, { kind: "cell", index: 3 });
    expect(context.ok).toBe(true);
    if (!context.ok) return;
    expect(context.label).toBe("Cell 3 (value 12)");
    expect(context.traceAnswer).toContain("being checked right now");
    expect(context.traceAnswer).toContain("Pointers on this cell: mid.");
    expect(context.details).toContain("index 3, value 12");
  });

  it("describes cells outside the range and rejects bad indices", () => {
    const ignored = buildAskContext(binary, 4, { kind: "cell", index: 0 });
    expect(ignored.ok).toBe(true);
    if (ignored.ok) expect(ignored.traceAnswer).toContain("outside the remaining range");

    expect(buildAskContext(binary, 0, { kind: "cell", index: 99 }).ok).toBe(false);
    expect(buildAskContext(factorial, 0, { kind: "cell", index: 0 }).ok).toBe(false);
  });
});

describe("buildAskContext — queue people", () => {
  it("explains a waiting person's position and the queue order", () => {
    const context = buildAskContext(queue, 2, { kind: "queue", label: "Person A" });
    expect(context.ok).toBe(true);
    if (!context.ok) return;
    expect(context.label).toBe("Person A");
    expect(context.traceAnswer).toContain("at the front (next to be served)");
    expect(context.details).toContain("Person A -> Person B");
  });

  it("explains a person joining at the back", () => {
    const context = buildAskContext(queue, 2, { kind: "queue", label: "Person B" });
    expect(context.ok).toBe(true);
    if (context.ok) expect(context.traceAnswer).toContain("at the back and joining on this step");
  });

  it("rejects people not in the queue and lessons without a queue", () => {
    expect(buildAskContext(queue, 2, { kind: "queue", label: "Person Z" }).ok).toBe(false);
    expect(buildAskContext(factorial, 0, { kind: "queue", label: "Person A" }).ok).toBe(false);
  });

  it("rejects out-of-range steps", () => {
    expect(buildAskContext(factorial, -1, { kind: "call", id: 1 }).ok).toBe(false);
    expect(buildAskContext(factorial, 99, { kind: "call", id: 1 }).ok).toBe(false);
  });
});

describe("AskPickSchema", () => {
  it("accepts the three pick kinds and rejects bad shapes", () => {
    expect(AskPickSchema.safeParse({ kind: "call", id: 2 }).success).toBe(true);
    expect(AskPickSchema.safeParse({ kind: "cell", index: 0 }).success).toBe(true);
    expect(AskPickSchema.safeParse({ kind: "queue", label: "Person A" }).success).toBe(true);
    expect(AskPickSchema.safeParse({ kind: "call", id: 0 }).success).toBe(false);
    expect(AskPickSchema.safeParse({ kind: "cell", index: -1 }).success).toBe(false);
    expect(AskPickSchema.safeParse({ kind: "queue", label: "  " }).success).toBe(false);
    expect(AskPickSchema.safeParse({ kind: "block" }).success).toBe(false);
  });
});

describe("answerAboutMoment", () => {
  it("returns a grounded trace answer without an LLM", async () => {
    const result = await answerAboutMoment(
      factorial,
      1,
      { kind: "call", id: 2 },
      "Why is this block here?",
      null,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.result.source).toBe("trace");
    expect(result.result.label).toBe("fact(2)");
    expect(result.result.answer).toContain("started at step 2 by fact(3)");
    expect(result.result.answer).toContain(factorial.trace[1].description);
  });

  it("uses the AI answer and sends grounded context in the prompt", async () => {
    let prompt = "";
    const answer = await answerAboutMoment(
      factorial,
      1,
      { kind: "call", id: 2 },
      "Why does fact(3) wait?",
      async (messages) => {
        prompt = messages[1].content;
        return { answer: "fact(3) is paused until fact(2) returns its value." };
      },
    );
    expect(answer).toEqual({
      ok: true,
      result: {
        source: "ai",
        answer: "fact(3) is paused until fact(2) returns its value.",
        label: "fact(2)",
      },
    });
    expect(prompt).toContain("Why does fact(3) wait?");
    expect(prompt).toContain("Parent: fact(3)");
    expect(prompt).toContain("Full trace:");
    expect(prompt).toContain("3. [call]");
  });

  it("falls back to the trace answer for invalid replies and errors", async () => {
    const invalid = await answerAboutMoment(
      factorial,
      1,
      { kind: "call", id: 2 },
      "Why?",
      async () => ({ answer: "" }),
    );
    expect(invalid.ok).toBe(true);
    if (invalid.ok) expect(invalid.result.source).toBe("trace");

    const throwing = await answerAboutMoment(
      factorial,
      1,
      { kind: "call", id: 2 },
      "Why?",
      async () => {
        throw new Error("network down");
      },
    );
    expect(throwing.ok).toBe(true);
    if (throwing.ok) expect(throwing.result.source).toBe("trace");
  });

  it("returns an error for a pick that is not on screen", async () => {
    const result = await answerAboutMoment(
      factorial,
      0,
      { kind: "call", id: 3 },
      "Why?",
      null,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/not visible/);
  });
});
