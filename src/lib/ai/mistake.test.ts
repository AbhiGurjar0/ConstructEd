import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import type { ChatMessage } from "./llm";
import { buildHeuristicMistake, buildMistakeMessages, findMistake } from "./mistake";

function load(topic: string): Lesson {
  const loaded = loadLesson(topic);
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  return loaded.lesson;
}

const TOPICS = ["factorial", "binary-search", "queue-ticket-counter"];

describe("buildHeuristicMistake", () => {
  for (const topic of TOPICS) {
    it(`${topic}: gives a usable hint at every step`, () => {
      const lesson = load(topic);
      for (let step = 0; step < lesson.trace.length; step++) {
        const result = buildHeuristicMistake(lesson, step);
        expect(result.misunderstanding.length).toBeGreaterThan(10);
        expect(result.misunderstanding.length).toBeLessThanOrEqual(300);
        expect(result.tip.length).toBeGreaterThan(5);
        expect(result.tip.length).toBeLessThanOrEqual(300);
        expect(result.replayStep).toBe(step);
      }
    });
  }

  it("tailors text to the event type", () => {
    const factorial = load("factorial");
    expect(buildHeuristicMistake(factorial, 0).misunderstanding).toMatch(/waits/);
    expect(buildHeuristicMistake(factorial, 3).misunderstanding).toMatch(/deepest active call/);

    const binary = load("binary-search");
    expect(buildHeuristicMistake(binary, 3).misunderstanding).toMatch(/smaller than the target 23/);
    expect(buildHeuristicMistake(binary, 4).tip).toMatch(/lo moves to 4/);
    expect(buildHeuristicMistake(binary, 6).tip).toMatch(/equals the target/);

    const queue = load("queue-ticket-counter");
    expect(buildHeuristicMistake(queue, 1).misunderstanding).toMatch(/back|front/);
    expect(buildHeuristicMistake(queue, 3).misunderstanding).toMatch(/first in, first out/);
  });

  it("clamps out-of-range steps", () => {
    const lesson = load("factorial");
    expect(buildHeuristicMistake(lesson, 99).replayStep).toBe(lesson.trace.length - 1);
    expect(buildHeuristicMistake(lesson, -5).replayStep).toBe(0);
  });
});

describe("buildMistakeMessages", () => {
  it("includes the lesson title, current step and the full trace", () => {
    const lesson = load("factorial");
    const messages = buildMistakeMessages(lesson, 2);
    expect(messages).toHaveLength(2);
    expect(messages[1].content).toContain(lesson.title);
    expect(messages[1].content).toContain("Current step: 3 of 6");
    expect(messages[1].content).toContain(lesson.trace[2].description);
    expect(messages[1].content).toContain("1. [call]");
    expect(messages[1].content).toContain("6. [return]");
  });
});

describe("findMistake", () => {
  const lesson = load("factorial");

  it("falls back to the heuristic without an LLM", async () => {
    const result = await findMistake(lesson, 3, null);
    expect(result.source).toBe("heuristic");
    expect(result).toMatchObject(buildHeuristicMistake(lesson, 3));
  });

  it("uses the AI reply and converts the 1-based replay step", async () => {
    const llam = async (messages: ChatMessage[]) => {
      expect(messages[1].content).toContain("fact(1) hits the base case");
      return {
        misunderstanding: "You might think fact(1) waits for another call.",
        tip: "The base case returns immediately.",
        replayStep: 4,
      };
    };
    const result = await findMistake(lesson, 3, llam);
    expect(result).toEqual({
      source: "ai",
      misunderstanding: "You might think fact(1) waits for another call.",
      tip: "The base case returns immediately.",
      replayStep: 3,
    });
  });

  it("falls back when the AI replay step is out of range", async () => {
    const result = await findMistake(lesson, 1, async () => ({
      misunderstanding: "Wrong.",
      tip: "Wrong.",
      replayStep: 99,
    }));
    expect(result.source).toBe("heuristic");
    expect(result.replayStep).toBe(1);
  });

  it("falls back for invalid shapes and errors", async () => {
    const invalid = await findMistake(lesson, 1, async () => ({ misunderstanding: "" }));
    expect(invalid.source).toBe("heuristic");

    const throwing = await findMistake(lesson, 1, async () => {
      throw new Error("network down");
    });
    expect(throwing.source).toBe("heuristic");
  });
});
