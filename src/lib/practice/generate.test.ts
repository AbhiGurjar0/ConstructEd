import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import { deriveSceneState } from "@/lib/player/derive";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import { buildPracticeQuestions, isCorrectPick, type PracticeQuestion } from "./generate";

function load(topic: string): Lesson {
  const loaded = loadLesson(topic);
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  return loaded.lesson;
}

function checkBounds(lesson: Lesson, question: PracticeQuestion) {
  const last = lesson.trace.length - 1;
  expect(question.sceneStep).toBeGreaterThanOrEqual(0);
  expect(question.sceneStep).toBeLessThanOrEqual(last);
  expect(question.replayFrom).toBeGreaterThanOrEqual(0);
  expect(question.replayFrom).toBeLessThanOrEqual(question.replayTo);
  expect(question.replayTo).toBeLessThanOrEqual(last);
  expect(question.prompt.length).toBeGreaterThan(10);
  expect(question.explanation.length).toBeGreaterThan(10);
}

describe("practice questions — factorial", () => {
  const lesson = load("factorial");
  const questions = buildPracticeQuestions(lesson);

  it("builds three questions and keeps all steps in bounds", () => {
    expect(questions.map((question) => question.id)).toEqual([
      "base-case",
      "next-return",
      "parent-call",
    ]);
    for (const question of questions) checkBounds(lesson, question);
  });

  it("accepts correct call picks and rejects wrong ones", () => {
    const byId = new Map(questions.map((question) => [question.id, question]));
    expect(byId.get("base-case")?.answer).toEqual({ kind: "call", ids: [3] });
    expect(byId.get("next-return")?.answer).toEqual({ kind: "call", ids: [2] });
    expect(byId.get("parent-call")?.answer).toEqual({ kind: "call", ids: [1] });

    const baseQuestion = byId.get("base-case")!;
    expect(isCorrectPick(baseQuestion, { kind: "call", id: 3 })).toBe(true);
    expect(isCorrectPick(baseQuestion, { kind: "call", id: 1 })).toBe(false);
    expect(isCorrectPick(baseQuestion, { kind: "cell", index: 3 })).toBe(false);
  });

  it("asks about calls that exist in the scene shown", () => {
    for (const question of questions) {
      const state = deriveSceneState(lesson, question.sceneStep);
      if (question.answer.kind === "call") {
        for (const id of question.answer.ids) {
          expect(state.calls.some((call) => call.id === id)).toBe(true);
        }
      }
    }
  });

  it("next-return shows the call that is active and returns on the next step", () => {
    const question = questions.find((item) => item.id === "next-return")!;
    const before = deriveSceneState(lesson, question.sceneStep);
    const after = lesson.trace[question.replayTo];
    expect(after.type).toBe("return");
    expect(before.activeId).toBe(question.answer.kind === "call" ? question.answer.ids[0] : -1);
  });
});

describe("practice questions — binary search", () => {
  const lesson = load("binary-search");
  const questions = buildPracticeQuestions(lesson);

  it("builds three questions with valid bounds", () => {
    expect(questions.map((question) => question.id)).toEqual([
      "first-mid",
      "keep-half",
      "next-mid",
    ]);
    for (const question of questions) checkBounds(lesson, question);
  });

  it("first check is index 3 for the default array", () => {
    const question = questions[0];
    expect(question.answer).toEqual({ kind: "cell", indices: [3] });
    expect(isCorrectPick(question, { kind: "cell", index: 3 })).toBe(true);
    expect(isCorrectPick(question, { kind: "cell", index: 0 })).toBe(false);
  });

  it("keep-half accepts any cell in the remaining right half", () => {
    const question = questions[1];
    expect(question.answer).toEqual({ kind: "cell", indices: [4, 5, 6] });
    for (const index of [4, 5, 6]) {
      expect(isCorrectPick(question, { kind: "cell", index })).toBe(true);
    }
    for (const index of [0, 1, 2, 3]) {
      expect(isCorrectPick(question, { kind: "cell", index })).toBe(false);
    }
  });

  it("next check after narrowing lo to 4 is index 5", () => {
    const question = questions[2];
    expect(question.answer).toEqual({ kind: "cell", indices: [5] });
    expect(question.sceneStep).toBe(4);
  });

  it("every cell answer exists in the lesson array", () => {
    const values = lesson.data?.array ?? [];
    for (const question of questions) {
      if (question.answer.kind !== "cell") continue;
      for (const index of question.answer.indices) {
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(values.length);
      }
    }
  });
});

describe("practice questions — queue ticket counter", () => {
  const lesson = load("queue-ticket-counter");
  const questions = buildPracticeQuestions(lesson);

  it("builds three front-of-queue questions", () => {
    expect(questions).toHaveLength(3);
    for (const question of questions) checkBounds(lesson, question);
  });

  it("accepts the front person and rejects another person", () => {
    expect(questions.map((question) => question.answer)).toEqual([
      { kind: "queue", labels: ["Person A"] },
      { kind: "queue", labels: ["Person B"] },
      { kind: "queue", labels: ["Person C"] },
    ]);
    const first = questions[0];
    expect(isCorrectPick(first, { kind: "queue", label: "Person A" })).toBe(true);
    expect(isCorrectPick(first, { kind: "queue", label: "Person B" })).toBe(false);
    expect(isCorrectPick(first, { kind: "call", id: 1 })).toBe(false);
  });

  it("the accepted answer is visible in the scene shown", () => {
    for (const question of questions) {
      const state = deriveQueueState(lesson, question.sceneStep);
      if (question.answer.kind !== "queue" || !state) continue;
      for (const label of question.answer.labels) {
        expect(state.items.some((item) => item.label === label)).toBe(true);
      }
    }
  });
});

describe("practice questions — edge cases", () => {
  it("returns no questions for a lesson with no calls, array or queue", () => {
    const custom: Lesson = {
      version: "1",
      topic: "custom",
      title: "Custom lesson",
      category: "other",
      difficulty: "beginner",
      reviewStatus: "draft",
      components: ["blocks"],
      chapters: [{ title: "Chapter", text: "Only a block." }],
      input: { name: "n", type: "number", default: 1 },
      trace: [{ type: "update", name: "x", value: 1, description: "x is 1." }],
    };
    expect(buildPracticeQuestions(custom)).toEqual([]);
  });

  it("does not build recursion questions for generic AI lessons that use calls", () => {
    const generic: Lesson = {
      version: "1",
      topic: "merge-sort",
      title: "Merge sort",
      category: "algorithms",
      difficulty: "beginner",
      reviewStatus: "ai-generated",
      components: ["blocks", "tree", "tokens"],
      chapters: [{ title: "Idea", text: "Split then merge." }],
      trace: [
        { type: "call", id: 1, parent: null, name: "Merge sort", args: [], description: "Start." },
        { type: "return", id: 1, value: "sorted", description: "Done." },
      ],
    };
    expect(buildPracticeQuestions(generic)).toEqual([]);
  });

  it("every verified lesson produces 3–5 questions", () => {
    for (const topic of ["factorial", "binary-search", "queue-ticket-counter"]) {
      const questions = buildPracticeQuestions(load(topic));
      expect(questions.length).toBeGreaterThanOrEqual(3);
      expect(questions.length).toBeLessThanOrEqual(5);
    }
  });
});
