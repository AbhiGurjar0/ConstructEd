import { describe, expect, it } from "vitest";
import { chapterDestination, chapterFocus, chapterStep } from "./explain";
import { loadLesson } from "./load";

describe("chapterStep", () => {
  it("spreads five chapters across a six-step trace", () => {
    expect([0, 1, 2, 3, 4].map((index) => chapterStep(index, 5, 6))).toEqual([0, 1, 3, 4, 5]);
  });

  it("always stays inside the trace", () => {
    expect(chapterStep(-2, 5, 6)).toBe(0);
    expect(chapterStep(99, 5, 6)).toBe(5);
    expect(chapterStep(1, 5, 1)).toBe(0);
    expect(chapterStep(0, 1, 6)).toBe(0);
  });

  it("is non-decreasing for every verified lesson", () => {
    for (const topic of ["factorial", "binary-search", "queue-ticket-counter"]) {
      const loaded = loadLesson(topic);
      if (!loaded.ok) throw new Error(loaded.errors.join("; "));
      const lesson = loaded.lesson;
      let previous = -1;
      for (let index = 0; index < lesson.chapters.length; index++) {
        const step = chapterStep(index, lesson.chapters.length, lesson.trace.length);
        expect(step).toBeGreaterThanOrEqual(previous);
        expect(step).toBeLessThan(lesson.trace.length);
        previous = step;
      }
      expect(previous).toBe(lesson.trace.length - 1);
    }
  });
});

describe("chapterFocus", () => {
  it("maps components to camera focus", () => {
    expect(chapterFocus("callTree")).toBe("tree");
    expect(chapterFocus("callStack")).toBe("stack");
    expect(chapterFocus("tree")).toBe("tree");
    expect(chapterFocus("blocks")).toBe("tree");
    expect(chapterFocus("stack")).toBe("stack");
    expect(chapterFocus("array")).toBeNull();
    expect(chapterFocus("queue")).toBeNull();
    expect(chapterFocus(undefined)).toBeNull();
  });
});

it("holds the complete factorial stack before starting the return chapter", () => {
  const loaded = loadLesson("factorial");
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  const lesson = loaded.lesson;
  expect(lesson.chapters.map((_, index) => chapterDestination(lesson, index))).toEqual([0, 1, 2, 4, 5]);
});
