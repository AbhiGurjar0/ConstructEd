import { describe, expect, it } from "vitest";
import { validateLesson } from "../lesson/schema";
import { buildBinarySearchLesson, buildFactorialLesson, buildQueueLesson } from "../trace/verified-lessons";
import { deriveArrayState } from "./deriveArray";
import { buildWalkthrough } from "./walkthrough";

describe("beginner code walkthrough", () => {
  it("explains every ticket counter line and follows each decision in order", () => {
    const lesson = buildQueueLesson("AB");
    const steps = buildWalkthrough(lesson);
    expect(steps.map(s => s.line)).toEqual([
      1, 1, 2, 3, 4, 5, 6, 10, 4, 5, 6, 7, 8, 9, 10, 4, 11, 12, 13, 14, 11, 15, 16,
    ]);
    expect(steps[6].description).toContain("Skip lines 7 and 8");
    expect(steps[10].description).toContain("serve A");
    expect(steps[12].description).toContain("0 to 1");
    expect(steps[18].description).toContain("1 to 2");
    expect(steps.at(-1)?.description).toContain("returns 2");
  });

  it("keeps skipped instructions available to read without running them", () => {
    const lesson = buildQueueLesson("X");
    expect(buildWalkthrough(lesson).map(s => s.line)).toEqual([
      1, 1, 2, 3, 4, 5, 6, 10, 4, 11, 12, 13, 14, 11, 15, 16,
    ]);
    expect(lesson.lineExplanations?.[6]).toContain("shift()");
    expect(buildWalkthrough(buildFactorialLesson(1)).map(s => s.line)).toEqual([1, 1, 2, 2, 4]);
    expect(buildWalkthrough(buildBinarySearchLesson(12)).map(s => s.line)).toEqual([1, 1, 2, 3, 4, 5, 6, 6, 6, 11]);
    expect(buildWalkthrough(buildBinarySearchLesson(9)).map(s => s.line).slice(-4)).toEqual([9, 4, 10, 11]);
  });

  it("keeps each line connected to the most recent scene change", () => {
    for (const lesson of [buildQueueLesson(), buildFactorialLesson(), buildBinarySearchLesson()]) {
      let index = -1;
      for (const step of buildWalkthrough(lesson)) {
        if (step.type !== "code") index++;
        expect(step.traceIndex).toBe(index);
        expect(lesson.lineExplanations?.[step.line! - 1]).toBeTruthy();
      }
      expect(index).toBe(lesson.trace.length - 1);
    }
  });

  it("only shows search pointers after their assignment in the walkthrough", () => {
    const lesson = buildBinarySearchLesson();
    const labels = (index: number) => deriveArrayState(lesson, index, true)?.pointers.map(p => p.label);
    expect(labels(-1)).toEqual([]);
    expect(labels(0)).toEqual(["lo"]);
    expect(labels(1)).toEqual(["lo", "hi"]);
  });

  it("rejects missing explanations and out-of-range visits", () => {
    const lesson = buildQueueLesson();
    expect(validateLesson({ ...lesson, lineExplanations: ["Only one line"] }).ok).toBe(false);
    lesson.trace[0].before = [{ line: 17, description: "Missing line" }];
    expect(validateLesson(lesson).ok).toBe(false);
  });
});
