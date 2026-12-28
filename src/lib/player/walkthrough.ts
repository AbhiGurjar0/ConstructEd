import type { Lesson, LineNote, TraceEvent } from "../lesson/schema";

export type ReadingStep = LineNote & { type: "code" };
export type PlayerStep = (TraceEvent | ReadingStep) & { traceIndex: number };

/** The code player can pause between scene changes. Keep the original trace
 * indexes for 3D, Ask, Practice, and the other consumers of the lesson file. */
export function buildWalkthrough(lesson: Lesson): PlayerStep[] {
  const steps: PlayerStep[] = [];
  lesson.trace.forEach((event, traceIndex) => {
    for (const note of event.before ?? []) {
      steps.push({ ...note, type: "code", traceIndex: traceIndex - 1 });
    }
    steps.push({ ...event, traceIndex });
  });
  const last = lesson.trace.at(-1);
  if (lesson.lineExplanations && lesson.code?.at(-1)?.trim() === "}" && last) {
    // The final brace is a source boundary, never a second return.
    steps.push({
      type: "code",
      line: lesson.code.length,
      traceIndex: lesson.trace.length - 1,
      description: last.description,
    });
  }
  return steps;
}

/** Find the playback position where a particular scene change happened. */
export function playbackIndex(steps: PlayerStep[], traceIndex: number): number {
  return steps.findIndex(step => step.type !== "code" && step.traceIndex === traceIndex);
}
