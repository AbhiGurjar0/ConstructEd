import { chart, histogram } from "./charts";
import { contextAt, type Context } from "./model";
import { matching, windowRange } from "./sequences";
import { balloons, coins, table } from "./tables";
import { fenwick, heap, segments } from "./trees";
import type { ArrayView, Lesson } from "@/lib/lesson/schema";

const renderers: Record<ArrayView, (state: Context) => void> = {
  rising: chart, prices: chart, histogram, minimums: histogram, rain: histogram, merge: histogram,
  segments, heap, fenwick, balloons, coins, matrix: table, palindrome: table,
  pattern: matching, prefix: matching, mirror: matching,
  window: windowRange, shortest: windowRange, partition: windowRange, split: windowRange,
};

export function diagramAt(lesson: Lesson, index: number) {
  // Reading steps before the first scene change carry traceIndex -1; show the
  // opening diagram state instead of falling back to a plain array.
  const step = Math.min(Math.max(Math.trunc(index), 0), lesson.trace.length - 1);
  const state = contextAt(lesson, step);
  if (!state) return null;
  renderers[state.diagram.view](state);
  return state.diagram;
}
