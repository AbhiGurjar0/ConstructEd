import { describe, expect, it } from "vitest";
import { buildAdvancedLessons } from "../../../scripts/advanced-lessons";
import { buildBinarySearchLesson, buildFactorialLesson, buildQueueLesson } from "../trace/verified-lessons";
import { deriveExecution } from "./execution";
import { transfers } from "./transfers";
import { buildWalkthrough } from "./walkthrough";

describe("recorded value paths", () => {
  it("reads the old count before sending the new count back to the same card", () => {
    const steps = buildWalkthrough(buildQueueLesson("AB"));
    const links = (i: number) => transfers(deriveExecution(steps, i)!, steps[i]);
    expect(links(12)).toEqual([
      { slot: "served", port: "source", label: "0", write: false },
      { slot: "served", port: "result", label: "1", write: true },
    ]);
    expect(links(6)).toMatchObject([{ slot: "queue", label: "length 1", write: false }]);
    expect(links(8)).toMatchObject([{ slot: "people", label: '"B"' }, { slot: "person", label: '"B"' }]);
    expect(links(9)).toMatchObject([
      { slot: "person", label: '"B"', write: false },
      { scene: "queue-item", label: '"B"', write: true },
      { slot: "queue", label: '["A", "B"]', write: true },
    ]);
    expect(links(11)).toMatchObject([
      { slot: "queue", label: '"A"', write: false },
      { scene: "queue-item", label: '"A"', write: false },
      { slot: "queue", label: '["B"]', write: true },
    ]);
  });

  it("distinguishes the array length, middle index, cell value and target", () => {
    const steps = buildWalkthrough(buildBinarySearchLesson(23));
    const links = (i: number) => transfers(deriveExecution(steps, i)!, steps[i]);
    expect(links(3)[0]).toMatchObject({ slot: "arr", label: "length 7" });
    expect(links(6)).toMatchObject([
      { slot: "mid", label: "3" }, { scene: "cell-3", label: "12" }, { slot: "arr", label: "12" },
    ]);
    expect(links(7).at(-1)).toMatchObject({ slot: "target", label: "23" });
    expect(links(9)).toMatchObject([{ slot: "mid", label: "3" }, { slot: "lo", label: "4" }]);
  });

  it("connects only the current recursive argument and clears the links on return", () => {
    const steps = buildWalkthrough(buildFactorialLesson(4));
    for (const [i, step] of steps.entries()) {
      const state = deriveExecution(steps, i)!;
      const links = transfers(state, step);
      if (step.type === "call" || state.reads.includes("n")) {
        const frame = links.find(link => link.scene === "frame");
        expect(frame?.label).toBe(String(state.frames.at(-1)!.locals[0].value));
        expect(frame?.write).toBe(step.type === "call");
      } else expect(links).toEqual([]);
    }
  });

  it("routes advanced lessons to visible locals and the actual focused or written cells", () => {
    for (const lesson of buildAdvancedLessons()) {
      const steps = buildWalkthrough(lesson);
      for (const [i, step] of steps.entries()) {
        const state = deriveExecution(steps, i)!;
        const links = transfers(state, step);
        if (step.type !== "update" || !step.snapshot) {
          expect(links).toEqual([]);
          continue;
        }
        const { cells, pointers } = step.snapshot;
        for (const link of links) {
          expect(link.label).toBeTruthy();
          if (link.slot) {
            expect(state.frames.at(-1)?.locals.some(v => v.name === link.slot)).toBe(true);
          } else {
            const cell = Number(link.scene?.slice(5));
            expect(link.label).toBe(String(cells[cell]));
            if (link.write) {
              expect(Array.isArray(state.previous) && state.previous[cell] !== cells[cell]).toBe(true);
            } else expect(Object.values(pointers)).toContain(cell);
          }
        }
      }
    }
  });
});
