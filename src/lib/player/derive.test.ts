import { describe, expect, it } from "vitest";
import type { Lesson } from "@/lib/lesson/schema";
import { loadLesson } from "@/lib/lesson/load";
import { deriveSceneState, TREE_X_GAP } from "./derive";

function factorialLesson(): Lesson {
  const result = loadLesson("factorial");
  if (!result.ok) throw new Error(result.errors.join("; "));
  return result.lesson;
}

const lesson = factorialLesson();

describe("deriveSceneState — factorial trace", () => {
  it("step 0 shows only the root call as active", () => {
    const state = deriveSceneState(lesson, 0);
    expect(state.currentEvent).toMatchObject({ type: "call", id: 1 });
    expect(state.calls).toHaveLength(1);
    expect(state.activeStack).toEqual([1]);
    expect(state.activeId).toBe(1);
    expect(state.calls[0]).toMatchObject({ id: 1, status: "active", isBase: false });
    expect(state.token).toBeNull();
  });

  it("step 1 has a waiting parent and an active child", () => {
    const state = deriveSceneState(lesson, 1);
    expect(state.activeStack).toEqual([1, 2]);
    expect(state.calls.map((c) => [c.id, c.status])).toEqual([
      [1, "waiting"],
      [2, "active"],
    ]);
  });

  it("step 2 marks fact(1) as the base case", () => {
    const state = deriveSceneState(lesson, 2);
    expect(state.activeStack).toEqual([1, 2, 3]);
    for (const call of state.calls) {
      expect(call.status).toBe(call.id === 3 ? "active" : "waiting");
      expect(call.isBase).toBe(call.id === 3);
    }
  });

  it("step 3 pops fact(1) and sends its value to fact(2) as a token", () => {
    const state = deriveSceneState(lesson, 3);
    expect(state.currentEvent).toMatchObject({ type: "return", id: 3, value: 1 });
    expect(state.activeStack).toEqual([1, 2]);
    expect(state.activeId).toBe(2);

    const byId = new Map(state.calls.map((c) => [c.id, c]));
    expect(byId.get(3)).toMatchObject({
      status: "done",
      isBase: true,
      returnValue: 1,
    });
    expect(byId.get(2)?.status).toBe("active");
    expect(byId.get(1)?.status).toBe("waiting");

    const from = byId.get(3)!;
    const to = byId.get(2)!;
    expect(state.token).toEqual({
      callId: 3,
      value: 1,
      from: { x: from.x, y: from.y },
      to: { x: to.x, y: to.y },
    });
  });

  it("the last step finishes every call and returns to above the root", () => {
    const state = deriveSceneState(lesson, 5);
    expect(state.activeStack).toEqual([]);
    expect(state.activeId).toBeNull();
    expect(state.calls.every((c) => c.status === "done")).toBe(true);
    expect(state.calls.map((c) => c.returnValue)).toEqual([6, 2, 1]);

    const root = state.calls.find((c) => c.id === 1)!;
    expect(state.token).not.toBeNull();
    expect(state.token!.from).toEqual({ x: root.x, y: root.y });
    expect(state.token!.to.y).toBeGreaterThan(root.y);
  });

  it("positions are stable across steps and the root stays above children", () => {
    const first = deriveSceneState(lesson, 0).calls[0];
    const last = deriveSceneState(lesson, 5).calls;
    expect(last.find((c) => c.id === 1)).toMatchObject({ x: first.x, y: first.y });

    const root = last.find((c) => c.id === 1)!;
    const middle = last.find((c) => c.id === 2)!;
    const leaf = last.find((c) => c.id === 3)!;
    expect(root.y).toBeGreaterThan(middle.y);
    expect(middle.y).toBeGreaterThan(leaf.y);
    // A single chain stays in one column.
    expect(root.x).toBe(middle.x);
    expect(middle.x).toBe(leaf.x);
  });

  it("clamps out-of-range step numbers", () => {
    expect(deriveSceneState(lesson, 99).stepIndex).toBe(5);
    expect(deriveSceneState(lesson, -3).stepIndex).toBe(0);
  });
});

describe("deriveSceneState — branching tree", () => {
  const branching: Lesson = {
    version: "1",
    topic: "branch",
    title: "Branching example",
    category: "test",
    difficulty: "beginner",
    reviewStatus: "draft",
    components: ["callTree"],
    chapters: [{ title: "Chapter", text: "A tiny branching trace." }],
    input: { name: "n", type: "number", default: 2 },
    trace: [
      { type: "call", id: 1, parent: null, args: [2], description: "root call" },
      { type: "call", id: 2, parent: 1, args: [1], description: "left child" },
      { type: "return", id: 2, value: 1, description: "left returns" },
      { type: "call", id: 3, parent: 1, args: [0], description: "right child" },
      { type: "return", id: 3, value: 0, description: "right returns" },
      { type: "return", id: 1, value: 1, description: "root returns" },
    ],
  };

  it("places two children on opposite sides of the parent", () => {
    const state = deriveSceneState(branching, 5);
    const [root, left, right] = [1, 2, 3].map((id) => state.calls.find((c) => c.id === id)!);
    expect(root.x).toBe(0);
    expect(left.x).toBe(-TREE_X_GAP / 2);
    expect(right.x).toBe(TREE_X_GAP / 2);
    expect(root.y).toBeGreaterThan(left.y);
    expect(left.y).toBe(right.y);
  });

  it("keeps the parent active while the second child is running", () => {
    const state = deriveSceneState(branching, 3);
    expect(state.activeStack).toEqual([1, 3]);
    const byId = new Map(state.calls.map((c) => [c.id, c]));
    expect(byId.get(2)?.status).toBe("done");
    expect(byId.get(1)?.status).toBe("waiting");
    expect(byId.get(3)?.status).toBe("active");
    // A future child is not shown yet.
    expect(deriveSceneState(branching, 2).calls.map((c) => c.id)).toEqual([1, 2]);
  });

  it("treats leaf calls as base cases", () => {
    const state = deriveSceneState(branching, 5);
    expect(state.calls.map((c) => [c.id, c.isBase])).toEqual([
      [1, false],
      [2, true],
      [3, true],
    ]);
  });
});
