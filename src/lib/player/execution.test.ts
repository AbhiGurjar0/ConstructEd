import { describe, expect, it } from "vitest";
import { buildBinarySearchLesson, buildFactorialLesson, buildQueueLesson } from "../trace/verified-lessons";
import { buildWalkthrough } from "./walkthrough";
import { deriveExecution } from "./execution";
import { validateLesson } from "../lesson/schema";

describe("visual execution", () => {
  it("separates definition, call, allocation, mutation and end of an iteration", () => {
    const steps = buildWalkthrough(buildQueueLesson("XX"));
    const state = (index: number) => deriveExecution(steps, index)!;
    const locals = (index: number) => Object.fromEntries(
      state(index).frames[0].locals.map(binding => [binding.name, binding.value]),
    );
    expect(state(0).frames).toEqual([]);
    expect(locals(1)).toEqual({ people: "XX" });
    expect(locals(2)).toEqual({ people: "XX", queue: [] });
    expect(locals(4)).toEqual({ people: "XX", queue: [], served: 0, person: "X" });
    expect(locals(5).queue).toEqual(["X"]);
    expect(state(4).reads).toEqual(["people"]);
    expect(state(5).reads).toEqual(["person"]);
    expect(state(6).reads).toEqual(["queue"]);
    expect(state(6).flow).toEqual(["1 ≥ 2", "False", "Line 10"]);
    expect(state(7).removed?.name).toBe("person");
    expect(locals(7)).not.toHaveProperty("person");
    expect(locals(9).queue).toEqual(["X", "X"]);
    expect(locals(11).queue).toEqual(["X"]);
    expect(state(12).flow).toEqual(["served = 0", "0 + 1", "served = 1"]);
    expect(state(12).previous).toBe(0);
    expect(locals(12).served).toBe(1);
    expect(state(steps.length - 1)).toMatchObject({ frames: [], result: 2 });
    expect(locals(3)).toEqual({ people: "XX", queue: [], served: 0 });
  });

  it("keeps a separate argument in each frame and sends results to the caller", () => {
    const steps = buildWalkthrough(buildFactorialLesson(4));
    const states = steps.map((_, i) => deriveExecution(steps, i)!);
    const deepest = states.find(s => s.frames.length === 4)!;
    expect(deepest.frames.map(f => f.locals[0].value)).toEqual([4, 3, 2, 1]);
    const returns = states.filter(s => s.action === "Return value");
    expect(returns.map(s => s.frames.length)).toEqual([3, 2, 1, 0]);
    expect(returns[0].flow).toEqual(["fact(1)", "Return 1", "fact(2)"]);
    expect(states.at(-1)?.result).toBe(24);
  });

  it("tracks the array, target, reads, boundaries and loop-scoped middle index", () => {
    const steps = buildWalkthrough(buildBinarySearchLesson(23));
    const states = steps.map((_, i) => deriveExecution(steps, i)!);
    expect(states[1].frames[0].locals.map(v => v.value)).toEqual([[2, 5, 8, 12, 16, 23, 38], 23]);
    expect(states.some(s => s.flow[1] === "arr[3]" && s.flow[2] === "12")).toBe(true);
    expect(states.find(s => s.action === "Update variable")?.flow).toEqual(["lo = 0", "3 + 1", "lo = 4"]);
    const end = states.find(s => s.removed?.name === "mid")!;
    expect(end.frames[0].locals.map(v => v.name)).toEqual(["arr", "target", "lo", "hi"]);
    expect(states.at(-1)?.result).toBe(5);
  });

  it("clears the last frame for edge inputs and returns the actual result", () => {
    for (const [lesson, expected] of [
      [buildBinarySearchLesson(0), -1], [buildBinarySearchLesson(12), 3],
      [buildFactorialLesson(10), 3628800], [buildQueueLesson("ABCDEFGH"), 8],
    ] as const) {
      const steps = buildWalkthrough(lesson);
      expect(deriveExecution(steps, steps.length - 1)).toMatchObject({ frames: [], result: expected });
    }
  });

  it("rejects malformed operations and leaves older lessons without a memory display", () => {
    const lesson = buildQueueLesson();
    const note = lesson.trace[0].before![0];
    Object.assign(note, { effect: { kind: "check", result: "yes" } });
    expect(validateLesson(lesson).ok).toBe(false);
    delete note.effect;
    expect(deriveExecution(buildWalkthrough(lesson), 0)).toBeNull();
  });
});
