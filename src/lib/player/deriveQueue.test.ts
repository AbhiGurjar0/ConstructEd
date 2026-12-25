import { describe, expect, it } from "vitest";
import { loadLesson } from "@/lib/lesson/load";
import type { Lesson } from "@/lib/lesson/schema";
import { deriveQueueState } from "./deriveQueue";

function queueLesson(): Lesson {
  const loaded = loadLesson("queue-ticket-counter");
  if (!loaded.ok) throw new Error(loaded.errors.join("; "));
  return loaded.lesson;
}

describe("deriveQueueState — ticket counter", () => {
  const lesson = queueLesson();
  // Trace steps for "ABCD": 0 update served, 1 enqueue A, 2 enqueue B, 3 dequeue A,
  // 4 update served 1, 5 enqueue C, 6 dequeue B, 7 update served 2,
  // 8 enqueue D, 9 dequeue C, 10 update served 3, 11 dequeue D,
  // 12 update served 4, 13 update result 4.

  it("starts with an empty queue and nobody served", () => {
    const state = deriveQueueState(lesson, 0);
    expect(state).not.toBeNull();
    expect(state?.items).toEqual([]);
    expect(state?.served).toBe(0);
    expect(state?.enteringId).toBeNull();
    expect(state?.leavingId).toBeNull();
  });

  it("highlights a person joining at the back", () => {
    const state = deriveQueueState(lesson, 1);
    expect(state?.items.map((item) => item.label)).toEqual(["Person A"]);
    expect(state?.enteringId).toBe(state?.items[0].id);
    expect(state?.leavingId).toBeNull();
  });

  it("keeps the order of waiting people", () => {
    const state = deriveQueueState(lesson, 2);
    expect(state?.items.map((item) => item.label)).toEqual(["Person A", "Person B"]);
    expect(state?.enteringId).toBe(state?.items[1].id);
  });

  it("keeps the leaving person visible on the dequeue step", () => {
    const state = deriveQueueState(lesson, 3);
    expect(state?.items.map((item) => item.label)).toEqual(["Person A", "Person B"]);
    expect(state?.leavingId).toBe(state?.items[0].id);
    expect(state?.enteringId).toBeNull();
  });

  it("removes the served person on the next step and updates served count", () => {
    const state = deriveQueueState(lesson, 4);
    expect(state?.items.map((item) => item.label)).toEqual(["Person B"]);
    expect(state?.served).toBe(1);
    expect(state?.leavingId).toBeNull();
  });

  it("serves everyone in first-in, first-out order", () => {
    const servedOrder: string[] = [];
    const seenIds = new Set<string>();
    for (let step = 0; step < lesson.trace.length; step++) {
      const state = deriveQueueState(lesson, step);
      if (!state) continue;
      const leaving = state.items.find((item) => item.id === state.leavingId);
      if (leaving && !seenIds.has(leaving.id)) {
        seenIds.add(leaving.id);
        servedOrder.push(leaving.label);
      }
    }
    expect(servedOrder).toEqual(["Person A", "Person B", "Person C", "Person D"]);
  });

  it("ends with an empty queue and everyone served", () => {
    const state = deriveQueueState(lesson, lesson.trace.length - 1);
    expect(state?.items).toEqual([]);
    expect(state?.served).toBe(4);
  });

  it("returns null for lessons that do not use a queue", () => {
    const factorial = loadLesson("factorial");
    if (!factorial.ok) throw new Error(factorial.errors.join("; "));
    expect(deriveQueueState(factorial.lesson, 0)).toBeNull();
  });
});
