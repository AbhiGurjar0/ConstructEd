import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import { Recorder, TraceLimitError } from "./tracer";
import { runTrace } from "./runners";
import {
  buildBinarySearchLesson,
  buildFactorialLesson,
  buildQueueLesson,
  VERIFIED_LESSON_BUILDERS,
} from "./verified-lessons";

function expectThrows(fn: () => unknown, pattern: RegExp) {
  expect(fn).toThrow(pattern);
}

describe("factorial runner", () => {
  it("records fact(3) from executed code", () => {
    const trace = runTrace("factorial", 3);
    expect(trace).toHaveLength(6);
    expect(trace.map((e) => e.type)).toEqual([
      "call",
      "call",
      "call",
      "return",
      "return",
      "return",
    ]);
    expect(trace[0]).toMatchObject({ type: "call", id: 1, parent: null, args: [3], line: 1 });
    expect(trace[1]).toMatchObject({ type: "call", id: 2, parent: 1, args: [2], line: 3 });
    expect(trace[2]).toMatchObject({ type: "call", id: 3, parent: 2, args: [1], line: 3 });
    expect(trace[3]).toMatchObject({ type: "return", id: 3, value: 1, line: 2 });
    expect(trace[4]).toMatchObject({ type: "return", id: 2, value: 2, line: 3 });
    expect(trace[5]).toMatchObject({ type: "return", id: 1, value: 6, line: 3 });
  });

  it("base case for n = 1 is a single call and return", () => {
    const trace = runTrace("factorial", 1);
    expect(trace).toHaveLength(2);
    expect(trace[0]).toMatchObject({ type: "call", id: 1, parent: null, args: [1] });
    expect(trace[1]).toMatchObject({ type: "return", id: 1, value: 1 });
  });

  it("computes the largest allowed input n = 10 (3628800)", () => {
    const trace = runTrace("factorial", 10);
    expect(trace.filter((e) => e.type === "call")).toHaveLength(10);
    expect(trace.filter((e) => e.type === "return")).toHaveLength(10);
    expect(trace[trace.length - 1]).toMatchObject({ type: "return", id: 1, value: 3628800 });
  });

  it("rejects inputs outside the limit", () => {
    expectThrows(() => runTrace("factorial", 0), /whole number from 1 to 10/);
    expectThrows(() => runTrace("factorial", 11), /whole number from 1 to 10/);
    expectThrows(() => runTrace("factorial", 2.5), /whole number from 1 to 10/);
    expectThrows(() => runTrace("factorial", "3"), /whole number from 1 to 10/);
  });
});

describe("binary search runner", () => {
  it("finds 23 in two comparisons", () => {
    const trace = runTrace("binary-search", 23);
    const compares = trace.filter((e) => e.type === "compare");
    expect(compares).toHaveLength(2);
    expect(compares[0]).toMatchObject({
      type: "compare",
      indices: [3],
      values: [12],
      target: 23,
      outcome: "less",
    });
    expect(compares[1]).toMatchObject({
      type: "compare",
      indices: [5],
      values: [23],
      target: 23,
      outcome: "equal",
    });
    expect(trace[trace.length - 1].type).toBe("compare");
  });

  it("reports -1 when the target is not in the array", () => {
    const trace = runTrace("binary-search", 10);
    const last = trace[trace.length - 1];
    expect(last).toMatchObject({ type: "update", name: "result", value: -1 });
    expect(trace.some((e) => e.type === "compare" && e.outcome === "equal")).toBe(false);
  });

  it("narrows the range using lo and hi updates", () => {
    const trace = runTrace("binary-search", 23);
    const updates = trace.filter((e) => e.type === "update");
    expect(updates.map((e) => [e.name, e.value])).toEqual([
      ["lo", 0],
      ["hi", 6],
      ["mid", 3],
      ["lo", 4],
      ["mid", 5],
    ]);
  });

  it("rejects inputs outside the limit", () => {
    expectThrows(() => runTrace("binary-search", -1), /whole number from 0 to 99/);
    expectThrows(() => runTrace("binary-search", 100), /whole number from 0 to 99/);
    expectThrows(() => runTrace("binary-search", 1.5), /whole number from 0 to 99/);
  });
});

describe("queue ticket-counter runner", () => {
  it("serves people in arrival order (FIFO)", () => {
    const trace = runTrace("queue-ticket-counter", "ABCD");
    const enqueued = trace.filter((e) => e.type === "enqueue").map((e) => e.value);
    const dequeued = trace.filter((e) => e.type === "dequeue").map((e) => e.value);
    expect(enqueued).toEqual(["A", "B", "C", "D"]);
    expect(dequeued).toEqual(["A", "B", "C", "D"]);
    expect(trace[trace.length - 1]).toMatchObject({ type: "update", name: "result", value: 4 });
  });

  it("serves a single person", () => {
    const trace = runTrace("queue-ticket-counter", "A");
    expect(trace.map((e) => e.type)).toEqual([
      "update",
      "enqueue",
      "dequeue",
      "update",
      "update",
    ]);
    expect(trace[trace.length - 1]).toMatchObject({ type: "update", name: "result", value: 1 });
  });

  it("rejects empty, too long or non-string input", () => {
    expectThrows(() => runTrace("queue-ticket-counter", ""), /at least one person/);
    expectThrows(() => runTrace("queue-ticket-counter", "ABCDEFGHI"), /at most 8 people/);
    expectThrows(() => runTrace("queue-ticket-counter", 5), /line of people/);
  });
});

describe("runner registry and limits", () => {
  it("rejects unknown topics", () => {
    expectThrows(() => runTrace("sorting-quicksort", 1), /No code runner/);
  });

  it("stops when a trace grows past the step limit", () => {
    const recorder = new Recorder(2);
    recorder.update("a", 1);
    recorder.update("a", 2);
    expectThrows(() => recorder.update("a", 3), /reached 2 steps/);
    try {
      recorder.update("a", 3);
    } catch (error) {
      expect(error).toBeInstanceOf(TraceLimitError);
    }
  });
});

describe("verified lesson files come from executed code", () => {
  const cases: { topic: string; build: () => Lesson }[] = [
    { topic: "factorial", build: () => buildFactorialLesson() },
    { topic: "binary-search", build: () => buildBinarySearchLesson() },
    { topic: "queue-ticket-counter", build: () => buildQueueLesson() },
  ];

  for (const { topic, build } of cases) {
    it(`${topic}: stored lesson validates and matches a fresh execution`, () => {
      const loaded = loadLesson(topic);
      expect(loaded.ok).toBe(true);
      if (!loaded.ok) return;

      const built = build();
      expect(loaded.lesson).toEqual(built);
      expect(loaded.lesson.input).toBeDefined();
      if (loaded.lesson.input) {
        expect(loaded.lesson.trace).toEqual(runTrace(topic, loaded.lesson.input.default));
      }
    });

    it(`${topic}: every generated trace passes the lesson validator`, () => {
      const loaded = loadLesson(topic);
      if (!loaded.ok) throw new Error(loaded.errors.join("; "));
      expect(VERIFIED_LESSON_BUILDERS.length).toBe(3);
      expect(loaded.lesson.reviewStatus).toBe("reviewed");
    });
  }

  it("every verified lesson accepts a different valid input", () => {
    expect(buildFactorialLesson(5).trace).toEqual(runTrace("factorial", 5));
    expect(buildBinarySearchLesson(16).trace).toEqual(runTrace("binary-search", 16));
    expect(buildQueueLesson("XYZ").trace).toEqual(runTrace("queue-ticket-counter", "XYZ"));
  });
});
