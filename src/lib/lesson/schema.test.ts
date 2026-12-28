/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LESSON_VERSION, TRACE_EVENT_TYPES, validateLesson, type Lesson } from "./schema";

const fixture = JSON.parse(
  readFileSync(join(process.cwd(), "content/lessons/factorial.json"), "utf8"),
) as Record<string, any>;

function clone(): any {
  return structuredClone(fixture);
}

function reject(mutate: (lesson: any) => void): string[] {
  const lesson = clone();
  mutate(lesson);
  const result = validateLesson(lesson);
  if (result.ok) throw new Error("Expected the lesson to be rejected");
  return result.errors;
}

function accept(mutate: (lesson: any) => void): Lesson {
  const lesson = clone();
  mutate(lesson);
  const result = validateLesson(lesson);
  if (!result.ok) {
    throw new Error(`Expected the lesson to be accepted: ${result.errors.join("; ")}`);
  }
  return result.lesson;
}

const hasError = (errors: string[], needle: string) =>
  errors.some((error) => error.toLowerCase().includes(needle.toLowerCase()));

describe("factorial lesson fixture", () => {
  it("is a valid reviewed lesson", () => {
    const result = validateLesson(fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const lesson = result.lesson;
    expect(lesson.version).toBe(LESSON_VERSION);
    expect(lesson.topic).toBe("factorial");
    expect(lesson.reviewStatus).toBe("reviewed");
    expect(lesson.components).toEqual(["callTree", "callStack"]);
    expect(lesson.chapters).toHaveLength(5);
    expect(lesson.code).toHaveLength(4);
    expect(lesson.input).toMatchObject({ name: "n", type: "number", default: 3 });
    expect(lesson.trace).toHaveLength(6);
    expect(lesson.trace[0]).toMatchObject({ type: "call", id: 1, parent: null });
    expect(lesson.trace[5]).toMatchObject({ type: "return", id: 1, value: 6 });
  });

  it("exposes the trace event types", () => {
    expect(TRACE_EVENT_TYPES).toEqual([
      "call",
      "return",
      "compare",
      "move",
      "enqueue",
      "dequeue",
      "update",
    ]);
  });

  it("accepts every trace event type in one trace", () => {
    const lesson = accept((l) => {
      delete l.code;
      delete l.lineExplanations;
      l.trace = [
        { type: "call", id: 1, parent: null, args: [], description: "root call" },
        { type: "update", name: "total", value: 0, description: "total starts at 0" },
        {
          type: "compare",
          indices: [0],
          values: [5],
          target: 5,
          outcome: "equal",
          description: "5 equals the target",
        },
        {
          type: "move",
          from: "array:0",
          to: "stack:top",
          value: 5,
          index: 0,
          description: "value moves onto the stack",
        },
        { type: "enqueue", value: "A", label: "person A", description: "A joins the queue" },
        { type: "dequeue", value: "A", label: "person A", description: "A is served" },
        { type: "return", id: 1, value: 5, description: "root returns 5" },
      ];
    });
    expect(lesson.trace).toHaveLength(7);
  });
});

describe("schema validation", () => {
  it("rejects unknown top-level fields", () => {
    const errors = reject((l) => {
      l.extra = true;
    });
    expect(hasError(errors, "extra")).toBe(true);
  });

  it("rejects unknown fields inside a trace event", () => {
    const errors = reject((l) => {
      l.trace[0].extra = 1;
    });
    expect(hasError(errors, "extra")).toBe(true);
  });

  it("rejects a version other than 1", () => {
    const errors = reject((l) => {
      l.version = "2";
    });
    expect(hasError(errors, "version")).toBe(true);
  });

  it("rejects a topic that is not kebab-case", () => {
    const errors = reject((l) => {
      l.topic = "Factorial!";
    });
    expect(hasError(errors, "topic")).toBe(true);
  });

  it("rejects an unknown component id", () => {
    const errors = reject((l) => {
      l.components = ["callTree", "hologram"];
    });
    expect(errors.some((e) => e.startsWith("components.1:"))).toBe(true);
  });

  it("rejects empty component, chapter and trace lists", () => {
    expect(reject((l) => (l.components = []))).not.toHaveLength(0);
    expect(reject((l) => (l.chapters = []))).not.toHaveLength(0);
    expect(reject((l) => (l.trace = []))).not.toHaveLength(0);
  });

  it("requires a text description on every trace event", () => {
    const errors = reject((l) => {
      delete l.trace[0].description;
    });
    expect(hasError(errors, "description")).toBe(true);
  });

  it("rejects an unknown trace event type", () => {
    const errors = reject((l) => {
      l.trace[0].type = "jump";
    });
    expect(errors.length).toBeGreaterThan(0);
    expect(hasError(errors, "trace.0")).toBe(true);
  });

  it("rejects a blank chapter title or text", () => {
    expect(reject((l) => (l.chapters[0].title = "   "))).not.toHaveLength(0);
    expect(reject((l) => (l.chapters[0].text = ""))).not.toHaveLength(0);
  });

  it("never throws on non-object input", () => {
    for (const input of [null, undefined, 42, "factorial", []]) {
      const result = validateLesson(input);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors.every((e) => typeof e === "string" && e.length > 0)).toBe(true);
      }
    }
  });
});

describe("integrity checks", () => {
  it("rejects duplicate components", () => {
    const errors = reject((l) => {
      l.components = ["callTree", "callStack", "callTree"];
    });
    expect(hasError(errors, 'duplicate component "callTree"')).toBe(true);
  });

  it("rejects an input default that does not match the input type", () => {
    const errors = reject((l) => {
      l.input.default = "three";
    });
    expect(hasError(errors, "expected a number")).toBe(true);
  });

  it("rejects an input default outside min / max", () => {
    const below = reject((l) => {
      l.input.default = 0;
    });
    expect(hasError(below, "less than the minimum 1")).toBe(true);

    const invalidRange = reject((l) => {
      l.input.min = 10;
      l.input.max = 2;
    });
    expect(hasError(invalidRange, "cannot be greater than input.max")).toBe(true);
  });

  it("rejects a string default longer than maxLength", () => {
    const errors = reject((l) => {
      l.input = { name: "text", type: "string", default: "abcd", maxLength: 2 };
    });
    expect(hasError(errors, "greater than maxLength 2")).toBe(true);
  });

  it("rejects limits that do not apply to the input type", () => {
    const errors = reject((l) => {
      l.input = { name: "text", type: "string", default: "abc", min: 1 };
    });
    expect(hasError(errors, "only apply to number inputs")).toBe(true);
  });

  it("rejects a trace line past the end of the code", () => {
    const errors = reject((l) => {
      l.trace[0].line = 99;
    });
    expect(hasError(errors, "past the end of code (4 lines)")).toBe(true);
  });

  it("rejects a trace line when the lesson has no code", () => {
    const errors = reject((l) => {
      delete l.code;
      delete l.lineExplanations;
    });
    expect(hasError(errors, "needs a code panel")).toBe(true);
  });

  it("rejects a return for an unknown call", () => {
    const errors = reject((l) => {
      l.trace[5].id = 99;
    });
    expect(hasError(errors, "unknown call 99")).toBe(true);
  });

  it("rejects a duplicate call id", () => {
    const errors = reject((l) => {
      l.trace[2].id = 2;
    });
    expect(hasError(errors, "duplicate call id 2")).toBe(true);
  });

  it("rejects a second return for the same call", () => {
    const errors = reject((l) => {
      l.trace.push({
        type: "return",
        id: 1,
        value: 6,
        description: "fact(3) returns again",
      });
    });
    expect(hasError(errors, "call 1 already returned")).toBe(true);
  });

  it("rejects a call whose parent has not started yet", () => {
    const errors = reject((l) => {
      l.trace[1].parent = 3;
    });
    expect(hasError(errors, "parent call 3 has not started yet")).toBe(true);
  });

  it("rejects a call whose parent already returned", () => {
    const errors = reject((l) => {
      l.trace = [
        { type: "call", id: 1, parent: null, args: [3], description: "root call" },
        { type: "call", id: 2, parent: 1, args: [2], description: "child call" },
        { type: "return", id: 2, value: 1, description: "child returns" },
        { type: "call", id: 3, parent: 2, args: [1], description: "late child" },
      ];
    });
    expect(hasError(errors, "parent call 2 already returned")).toBe(true);
  });

  it("rejects a call from a parent that is not the active call", () => {
    const errors = reject((l) => {
      l.trace = [
        { type: "call", id: 1, parent: null, args: [3], description: "root call" },
        { type: "call", id: 2, parent: 1, args: [2], description: "child call" },
        { type: "call", id: 3, parent: 2, args: [1], description: "grandchild call" },
        { type: "call", id: 4, parent: 1, args: [0], description: "skipped the active call" },
      ];
    });
    expect(hasError(errors, "is not the active call (call 3)")).toBe(true);
  });

  it("rejects a return that breaks stack order", () => {
    const errors = reject((l) => {
      l.trace = [
        { type: "call", id: 1, parent: null, args: [3], description: "root call" },
        { type: "call", id: 2, parent: 1, args: [2], description: "child call" },
        { type: "call", id: 3, parent: 2, args: [1], description: "grandchild call" },
        { type: "return", id: 2, value: 2, description: "returns out of order" },
      ];
    });
    expect(hasError(errors, "cannot return while call 3 is still active")).toBe(true);
  });

  it("rejects a compare whose indices and values differ in length", () => {
    const errors = reject((l) => {
      delete l.code;
      delete l.lineExplanations;
      l.trace = [
        { type: "call", id: 1, parent: null, args: [], description: "root call" },
        {
          type: "compare",
          indices: [0, 1],
          values: [5],
          description: "two indices, one value",
        },
      ];
    });
    expect(hasError(errors, "compare has 2 indices but 1 values")).toBe(true);
  });

  it("formats errors with their path", () => {
    const errors = reject((l) => {
      delete l.trace[0].description;
    });
    expect(errors.some((e) => e.startsWith("trace.0.description:"))).toBe(true);
  });
});

describe("A4 schema extensions", () => {
  it("accepts a whole-number input with integer: true", () => {
    const lesson = accept((l) => {
      l.input = { name: "n", type: "number", integer: true, default: 4, min: 1, max: 10 };
    });
    expect(lesson.input).toMatchObject({ integer: true, default: 4 });
  });

  it("rejects a non-whole default when integer is true", () => {
    const errors = reject((l) => {
      l.input = { name: "n", type: "number", integer: true, default: 2.5, min: 1, max: 10 };
    });
    expect(hasError(errors, "must be a whole number")).toBe(true);
  });

  it("rejects integer on a non-number input", () => {
    const errors = reject((l) => {
      l.input = { name: "people", type: "string", default: "AB", integer: true };
    });
    expect(hasError(errors, "only applies to number inputs")).toBe(true);
  });

  it("accepts component data for an array lesson", () => {
    const lesson = accept((l) => {
      l.components = ["array"];
      l.data = { array: [2, 5, 8, 12] };
    });
    expect(lesson.data?.array).toEqual([2, 5, 8, 12]);
  });

  it("rejects unknown fields and bad values in data", () => {
    const unknown = reject((l) => {
      l.data = { array: [1, 2], extra: true };
    });
    expect(hasError(unknown, "extra")).toBe(true);

    const badValue = reject((l) => {
      l.data = { array: [1, true] };
    });
    expect(badValue.length).toBeGreaterThan(0);
  });
});

describe("A6 AI lesson shape", () => {
  it("accepts an AI-style lesson with no code and no input", () => {
    const lesson = accept((l) => {
      delete l.code;
      delete l.lineExplanations;
      delete l.input;
      l.reviewStatus = "ai-generated";
      l.components = ["blocks", "tree", "tokens"];
      l.trace = [
        { type: "call", id: 1, parent: null, name: "Evaporation", args: [], description: "Water turns to vapour." },
        { type: "return", id: 1, value: "vapour", description: "Vapour rises." },
      ];
    });
    expect(lesson.input).toBeUndefined();
    expect(lesson.code).toBeUndefined();
    expect(lesson.reviewStatus).toBe("ai-generated");
  });
});
