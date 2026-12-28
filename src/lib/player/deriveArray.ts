import type { ArrayValue, Lesson } from "@/lib/lesson/schema";

/**
 * Array scene state for binary-search style lessons (Step A4).
 * Replays `update` events (lo, hi, mid, result) and `compare` events up to the
 * current step to produce highlighted cells and pointers.
 */

export type ArrayCellState = "normal" | "in-range" | "active" | "found" | "ignored";

export type ArrayPointer = {
  label: string;
  index: number;
};

export type ArraySceneState = {
  values: ArrayValue[];
  states: Record<number, ArrayCellState>;
  pointers: ArrayPointer[];
  foundIndex: number | null;
  result: number | undefined;
};

export function deriveArrayState(lesson: Lesson, requestedStep: number, followAssignments = false): ArraySceneState | null {
  const values = lesson.data?.array;
  if (!values || values.length === 0) return null;

  const trace = lesson.trace;
  const stepIndex = Math.min(Math.max(Math.trunc(requestedStep), followAssignments ? -1 : 0), trace.length - 1);

  const event = trace[stepIndex];
  if (event?.type === "update" && event.snapshot) {
    const { cells, pointers } = event.snapshot;
    const active = new Set(Object.values(pointers));
    return {
      values: cells,
      states: Object.fromEntries(cells.map((_, i) => [i, active.has(i) ? "active" : "in-range"])),
      pointers: Object.entries(pointers).map(([label, index]) => ({ label, index })),
      foundIndex: null,
      result: event.name === "result" && typeof event.value === "number" ? event.value : undefined,
    };
  }

  let showLo = !followAssignments;
  let showHi = !followAssignments;
  let lo = 0;
  let hi = values.length - 1;
  let mid: number | null = null;
  let activeIndex: number | null = null;
  let foundIndex: number | null = null;
  let result: number | undefined;

  for (let i = 0; i <= stepIndex; i++) {
    const event = trace[i];
    if (event.type === "update") {
      if (event.name === "lo" && typeof event.value === "number") {
        showLo = true;
        lo = event.value;
        mid = null;
      } else if (event.name === "hi" && typeof event.value === "number") {
        showHi = true;
        hi = event.value;
        mid = null;
      } else if (event.name === "mid" && typeof event.value === "number") {
        mid = event.value;
      } else if (event.name === "result" && typeof event.value === "number") {
        result = event.value;
      }
    } else if (event.type === "compare") {
      const index = event.indices[0];
      if (typeof index === "number" && index >= 0 && index < values.length) {
        mid = index;
        if (i === stepIndex) activeIndex = index;
        if (event.outcome === "equal") foundIndex = index;
      }
    }
  }

  const states: Record<number, ArrayCellState> = {};
  values.forEach((_, index) => {
    if (result === -1) {
      states[index] = "ignored";
    } else if (foundIndex !== null && index === foundIndex) {
      states[index] = "found";
    } else if (activeIndex === index) {
      states[index] = "active";
    } else if (index >= lo && index <= hi) {
      states[index] = "in-range";
    } else {
      states[index] = "ignored";
    }
  });

  const pointers: ArrayPointer[] = [];
  if (result === undefined && lo <= hi) {
    if (showLo) pointers.push({ label: "lo", index: lo });
    if (showHi) pointers.push({ label: "hi", index: hi });
    if (mid !== null && mid >= lo && mid <= hi) {
      pointers.push({ label: "mid", index: mid });
    }
  }

  return { values, states, pointers, foundIndex, result };
}
