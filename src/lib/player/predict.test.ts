import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import { buildFactorialLesson } from "@/lib/trace/verified-lessons";
import { buildPrediction } from "./predict";

function load(topic: string): Lesson {
  const loaded = loadLesson(topic);
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  return loaded.lesson;
}

const TOPICS = ["factorial", "binary-search", "queue-ticket-counter"];

describe("buildPrediction — verified lessons", () => {
  for (const topic of TOPICS) {
    it(`${topic}: every step before the end has a valid question`, () => {
      const lesson = load(topic);
      for (let step = 0; step < lesson.trace.length - 1; step++) {
        const question = buildPrediction(lesson, step);
        expect(question).not.toBeNull();
        if (!question) continue;

        expect(question.forStep).toBe(step);
        expect(question.nextStep).toBe(step + 1);
        expect(question.options.length).toBeGreaterThanOrEqual(2);
        expect(question.options.length).toBeLessThanOrEqual(4);

        const texts = question.options.map((option) => option.text);
        expect(new Set(texts).size).toBe(texts.length);

        const correct = question.options.find((option) => option.id === question.correctOptionId);
        expect(correct?.text).toBe(lesson.trace[step + 1].description);
        expect(question.explanation).toBe(lesson.trace[step + 1].description);
        expect(question.prompt).toContain(`Step ${step + 1} of ${lesson.trace.length}`);
      }
    });
  }

  it("returns null on the last step and for out-of-range steps", () => {
    const lesson = load("factorial");
    expect(buildPrediction(lesson, lesson.trace.length - 1)).toBeNull();
    expect(buildPrediction(lesson, -1)).toBeNull();
    expect(buildPrediction(lesson, 99)).toBeNull();
  });

  it("is deterministic", () => {
    const lesson = load("binary-search");
    expect(buildPrediction(lesson, 2)).toEqual(buildPrediction(lesson, 2));
  });

  it("varies where the correct option appears", () => {
    const lesson = load("factorial");
    const positions = new Set<string>();
    for (let step = 0; step < lesson.trace.length - 1; step++) {
      const question = buildPrediction(lesson, step);
      if (question) positions.add(question.correctOptionId);
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it("still builds three distinct options for a two-event lesson", () => {
    const lesson = buildFactorialLesson(1);
    expect(lesson.trace).toHaveLength(2);
    const question = buildPrediction(lesson, 0);
    expect(question).not.toBeNull();
    expect(question?.options).toHaveLength(3);
    expect(new Set(question?.options.map((option) => option.text)).size).toBe(3);
    const correct = question?.options.find(
      (option) => option.id === question.correctOptionId,
    );
    expect(correct?.text).toBe(lesson.trace[1].description);
  });
});
