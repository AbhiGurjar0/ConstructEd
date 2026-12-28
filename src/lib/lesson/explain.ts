import type { ComponentId, Lesson } from "./schema";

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

/** Stop the stack-building chapter before the first pop, even when rounding
 * the chapter boundaries would put it on a return event. */
export function chapterDestination(lesson: Lesson, index: number): number {
  const step = chapterStep(index, lesson.chapters.length, lesson.trace.length);
  if (lesson.chapters[index]?.focusComponent === "callStack"
    && lesson.chapters[index - 1]?.focusComponent !== "callStack"
    && index < lesson.chapters.length - 1
    && lesson.trace[step]?.type === "return"
    && lesson.trace[step - 1]?.type === "call") {
    return step - 1;
  }
  return step;
}
