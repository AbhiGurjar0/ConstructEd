import { describe, expect, it } from "vitest";
import { buildFactorialLesson } from "../trace/verified-lessons";
import { deriveSceneState } from "./derive";
import { callLayout, fitView, FOV, phase, queueLayout, queueSlot, returnPosition, rowPosition, stackPosition, trail } from "./journey";

describe("full scene framing", () => {
  for (const n of [1, 3, 5, 10]) {
    const lesson = buildFactorialLesson(n);
    const { calls } = deriveSceneState(lesson, lesson.trace.length - 1);
    const layout = callLayout(calls, true, true);
    it(`keeps all factorial(${n}) paths inside the view at either focus limit`, () => {
      for (const [width, height] of [[345, 453], [450, 490], [910, 650]]) {
        const fit = fitView(layout.bounds, width, height);
        const half = (fit.distance - 1.25) * Math.tan(FOV * Math.PI / 360);
        const visible = (x: number, y: number) => {
          expect(Math.abs(x - fit.x) + fit.panX).toBeLessThan(half * width / height);
          expect(Math.abs(y - fit.y) + fit.panY).toBeLessThan(half);
        };
        visible(calls[0].x, layout.dockY);
        visible(layout.stackX, layout.dockY);
        for (const call of calls) {
          const slot = { x: layout.stackX, y: layout.bottom + call.depth * layout.spacing };
          for (let i = 0; i <= 20; i++) {
            const { x, y } = stackPosition(call, slot, i / 20);
            visible(x - layout.blockWidth / 2, y - 0.8);
            visible(x + layout.blockWidth / 2, y + 0.8);
          }
        }
      }
    });
  }
});

describe("step travel", () => {
  it("starts at the call and ends in the slot, lifting clear of the frame below", () => {
    const from = { x: 0, y: -1.7 };
    const slot = { x: 4.6, y: 0.74 };
    expect(stackPosition(from, slot, 0)).toEqual({ ...from, z: 0 });
    expect(stackPosition(from, slot, 0.84).y).toBeGreaterThan(slot.y);
    expect(stackPosition(from, slot, 1).y).toBeCloseTo(slot.y);
    expect(phase(0.2, 0.33, 1)).toBe(0);
    expect(phase(1, 0, 0.54)).toBe(1);
  });

  it("uses the position of each moving value to draw its path in travel order", () => {
    const returning = trail(t => returnPosition({ x: 0, y: -2 }, { x: 0, y: 0 }, t));
    expect(returning[0]).toEqual([0, -2, .55]);
    expect(returning[16]).toEqual([.95, -1, .55]);
    expect(returning.at(-1)?.[1]).toBe(0);
    const leaving = trail(t => rowPosition(2, -3, .25, t));
    expect(leaving[0]).toEqual([2, 0, 0]);
    expect(leaving[16]).toEqual([-.5, .25, 0]);
    expect(leaving.at(-1)?.[0]).toBe(-3);
  });

  it("keeps the entrance and counter outside the waiting line", () => {
    const { gate } = queueLayout(2);
    expect(-gate).toBeLessThan(queueSlot(0, 2));
    expect(gate).toBeGreaterThan(queueSlot(1, 2));
    expect(queueSlot(0, 1)).toBe(0);
  });
});
