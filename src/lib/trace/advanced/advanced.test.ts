import { describe, expect, it } from "vitest";
import { buildAdvancedLessons } from "../../../../scripts/advanced-lessons";
import { loadLesson } from "../../lesson/load";
import { validateLesson } from "../../lesson/schema";
import { parseInput } from "../../lesson/input";
import { buildPracticeQuestions, isCorrectPick } from "../../practice/generate";
import { deriveArrayState } from "../../player/deriveArray";
import { deriveExecution } from "../../player/execution";
import { buildWalkthrough } from "../../player/walkthrough";
import { runTrace } from "../runners";
import { programs } from "./programs";

const lessons = buildAdvancedLessons();
const expected: Record<string, number | number[]> = {
  "largest-rectangle": 10, "subarray-minimums": 17, "trapping-rain-water": 7,
  "sliding-window-maximum": [3, 3, 5, 5, 6], "shortest-subarray": 2,
  "burst-balloons": 167, "matrix-chain-multiplication": 34, "palindrome-partitioning": 1,
  "optimal-game-strategy": 5, "stock-two-transactions": 7, "longest-increasing-subsequence": 3,
  "fenwick-tree": [2, 1, 1, 0], "segment-tree": 7, "split-array-largest-sum": 14,
  "heap-sort": [1, 2, 3, 4, 5], "count-inversions": 3, quickselect: 4, "kmp-search": 3,
  "z-algorithm": [0, 0, 3, 0, 1, 0], manacher: [1, 2, 1, 4, 1, 2, 1],
};

describe("advanced lessons", () => {
  it("ships every registered program with its own lesson", () => {
    expect(lessons.length).toBeGreaterThanOrEqual(20);
    expect(lessons.map(l => l.topic).sort()).toEqual(Object.keys(programs).sort());
  });

  for (const lesson of lessons) {
    const { topic, trace } = lesson;
    it(`${topic} matches the saved run, has a complete walkthrough and returns the expected result`, () => {
      expect(loadLesson(topic)).toEqual({ ok: true, lesson });
      expect(lesson.difficulty).toBe("advanced");
      expect(lesson.lineExplanations).toHaveLength(lesson.code!.length);
      expect(lesson.code!.join("\n")).not.toMatch(/show\(|number\[\]|\)!/);
      const steps = buildWalkthrough(lesson);
      const states = steps.map((_, index) => deriveExecution(steps, index)!);
      expect(states.every(s => s?.flow.every(Boolean))).toBe(true);
      const result = states.at(-1)!.result;
      expect(typeof result === "string" ? JSON.parse(result) : result).toEqual(expected[topic]);
      const questions = buildPracticeQuestions(lesson);
      expect(questions).toHaveLength(3);
      for (const question of questions) {
        const array = deriveArrayState(lesson, question.sceneStep)!;
        expect(array.values.filter((_, index) => isCorrectPick(question, { kind: "cell", index }))).toHaveLength(1);
        expect(question.replayTo).toBeLessThan(trace.length);
      }
    });

    it(`${topic} handles bounded custom input and snapshots without mutating the source`, () => {
      const { minimum, minLen } = programs[topic];
      for (const a of [Array(minLen).fill(minimum), Array(7).fill(9), [1,2,1,2,1,2,1], [7,6,5,4,3,2,1]]) {
        const input = [...a];
        const custom = runTrace(topic, input);
        expect(input).toEqual(a);
        expect(validateLesson({ ...lesson, data: { array: input }, trace: custom }).ok).toBe(true);
        expect(deriveArrayState({ ...lesson, trace: custom }, 0)?.values).toEqual(a);
        expect(custom.at(-1)).toMatchObject({ type: "update", name: "result" });
      }
      for (const input of [[], [0.5, 1, 2], Array(8).fill(1), [1, 10, 2]]) {
        expect(parseInput(lesson.input!, input.join(",")).ok).toBe(false);
        expect(() => runTrace(topic, input)).toThrow();
      }
    });
  }

  it("cross-checks sorting, intervals and prefix computations on repeated values", () => {
    for (let sample = 0; sample < 40; sample++) {
      const a = Array.from({ length: 6 }, (_, i) => Math.floor(sample / 3 ** i) % 3);
      const run = (key: string) => programs[key].run([...a], () => {});
      const sorted = [...a].sort((x,y) => x-y);
      const suffix = a.map((x,i) => a.slice(i+1).filter(y => y < x).length);
      const slices = a.flatMap((_,i) => a.slice(i).map((_,j) => a.slice(i,i+j+1)));
      expect(run("heap-sort")).toEqual(sorted);
      expect(run("quickselect")).toBe(sorted[2]);
      expect(run("fenwick-tree")).toEqual(suffix);
      expect(run("count-inversions")).toBe(suffix.reduce((s,x) => s+x, 0));
      expect(run("subarray-minimums")).toBe(slices.reduce((s,v) => s + Math.min(...v), 0));
      expect(run("largest-rectangle")).toBe(Math.max(...slices.map(v => v.length * Math.min(...v))));
      expect(run("kmp-search")).toBe(a.join("").indexOf("121"));
    }
  });
});
