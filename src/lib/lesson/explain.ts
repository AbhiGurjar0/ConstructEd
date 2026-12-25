import type { ComponentId } from "./schema";

export type ExplainFocus = "tree" | "stack" | null;

/**
 * Pick a representative trace step for each Explain chapter so the 3D scene
 * changes as the learner moves through the chapters.
 */
export function chapterStep(chapterIndex: number, chapterCount: number, traceLength: number): number {
  if (traceLength <= 1 || chapterCount <= 1) return 0;
  const index = Math.min(Math.max(Math.trunc(chapterIndex), 0), chapterCount - 1);
  const progress = index / (chapterCount - 1);
  return Math.min(traceLength - 1, Math.round(progress * (traceLength - 1)));
}

/** Camera focus for a chapter: call tree / blocks, stack, or the whole scene. */
export function chapterFocus(component: ComponentId | undefined): ExplainFocus {
  if (component === "callTree" || component === "tree" || component === "blocks") return "tree";
  if (component === "callStack" || component === "stack") return "stack";
  return null;
}
