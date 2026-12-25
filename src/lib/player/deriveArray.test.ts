import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import { runTrace } from "@/lib/trace/runners";
import { buildBinarySearchLesson } from "@/lib/trace/verified-lessons";
import { deriveArrayState } from "./deriveArray";

function binaryLesson(): Lesson {
  const loaded = loadLesson("binary-search");
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  return loaded.lesson;
}

function lessonWithTrace(base: Lesson, target: number): Lesson {
  return { ...base, trace: runTrace("binary-search", target) };
}

describe("deriveArrayState — binary search", () => {
  const lesson = binaryLesson();

  it("step 0 shows the whole array in range with lo and hi pointers", () => {
    const state = deriveArrayState(lesson, 0);
    expect(state).not.toBeNull();
    if (!state) return;
    expect(state.values).toEqual([2, 5, 8, 12, 16, 23, 38]);
    expect(state.pointers).toEqual([
      { label: "lo", index: 0 },
      { label: "hi", index: 6 },
    ]);
    expect(state.foundIndex).toBeNull();
    expect(state.states).toEqual(Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, "in-range"])));
  });

  it("step 2 shows the mid pointer", () => {
    const state = deriveArrayState(lesson, 2);
    expect(state?.pointers).toEqual([
      { label: "lo", index: 0 },
      { label: "hi", index: 6 },
      { label: "mid", index: 3 },
    ]);
  });

  it("step 3 highlights the cell being compared", () => {
    const state = deriveArrayState(lesson, 3);
    expect(state?.states[3]).toBe("active");
    expect(state?.states[0]).toBe("in-range");
    expect(state?.foundIndex).toBeNull();
  });

  it("step 4 discards values left of the new lo", () => {
    const state = deriveArrayState(lesson, 4);
    expect(state?.states).toEqual({
      0: "ignored",
      1: "ignored",
      2: "ignored",
      3: "ignored",
      4: "in-range",
      5: "in-range",
      6: "in-range",
    });
    expect(state?.pointers).toEqual([
      { label: "lo", index: 4 },
      { label: "hi", index: 6 },
    ]);
  });

  it("the final step marks the found cell", () => {
    const state = deriveArrayState(lesson, 6);
    expect(state?.foundIndex).toBe(5);
    expect(state?.states[5]).toBe("found");
    expect(state?.pointers).toEqual([
      { label: "lo", index: 4 },
      { label: "hi", index: 6 },
      { label: "mid", index: 5 },
    ]);
  });

  it("marks a target that is not in the array", () => {
    const missing = lessonWithTrace(lesson, 10);
    const state = deriveArrayState(missing, missing.trace.length - 1);
    expect(state?.foundIndex).toBeNull();
    expect(state?.result).toBe(-1);
    expect(state?.pointers).toEqual([]);
    expect(Object.values(state?.states ?? {}).every((v) => v === "ignored")).toBe(true);
  });

  it("returns null for lessons without array data", () => {
    const factorial = loadLesson("factorial");
    if (!factorial.ok) throw new Error(factorial.errors.join("; "));
    expect(deriveArrayState(factorial.lesson, 0)).toBeNull();
  });

  it("clamps step numbers", () => {
    expect(deriveArrayState(lesson, 99)?.foundIndex).toBe(5);
    expect(deriveArrayState(lesson, -3)?.pointers[0]).toEqual({ label: "lo", index: 0 });
  });

  it("builds a valid alternative target lesson", () => {
    const other = buildBinarySearchLesson(16);
    const state = deriveArrayState(other, other.trace.length - 1);
    expect(state?.foundIndex).toBe(4);
  });
});
