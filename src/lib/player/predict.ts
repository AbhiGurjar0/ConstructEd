import type { ReadingStep } from "./walkthrough";
import type { Lesson, TraceEvent } from "@/lib/lesson/schema";

/**
 * Predict mode (Step A7): at any step, build a "what happens next?" question
 * with 2–4 options. The correct option is always the description of the next
 * trace event; distractors come from other steps and safe fallbacks.
 */

export type PredictionOption = { id: string; text: string };

export type PredictionQuestion = {
  /** Step the learner is currently looking at. */
  forStep: number;
  /** Step that will be revealed after answering. */
  nextStep: number;
  prompt: string;
  options: PredictionOption[];
  correctOptionId: string;
  explanation: string;
};

function fallbackDistractor(event: TraceEvent | ReadingStep): string {
  switch (event.type) {
    case "code":
      return "The function starts over with a new input.";
    case "call":
      return "No new block or call starts at this step.";
    case "return":
      return typeof event.value === "number"
        ? `The call returns ${event.value + 1} instead.`
        : "The step finishes without sending a value back.";
    case "compare":
      return "The comparison does not change which cells are being checked.";
    case "update":
      return typeof event.value === "number"
        ? `${event.name} changes to ${event.value + 1}.`
        : `${event.name} stays as it is.`;
    case "enqueue":
      return "The person joins the front of the queue instead of the back.";
    case "dequeue":
      return "The newest arrival is served instead of the person at the front.";
    case "move":
      return "Nothing moves at this step.";
  }
}

export function buildPrediction(
  lesson: Lesson,
  stepIndex: number,
  trace: (TraceEvent | ReadingStep)[] = lesson.trace,
): PredictionQuestion | null {
  const nextIndex = stepIndex + 1;
  if (stepIndex < 0 || nextIndex >= trace.length) return null;

  const currentEvent = trace[stepIndex];
  const nextEvent = trace[nextIndex];
  const correctText = nextEvent.description;

  const candidates: string[] = [];
  const add = (text: string) => {
    const trimmed = text.trim();
    if (trimmed && trimmed !== correctText && !candidates.includes(trimmed)) {
      candidates.push(trimmed);
    }
  };

  // Prefer descriptions of other events of the same type, nearest first.
  for (let offset = 2; offset < trace.length && candidates.length < 2; offset++) {
    for (const index of [nextIndex + offset, nextIndex - offset]) {
      if (index < 0 || index >= trace.length || index === stepIndex || index === nextIndex) {
        continue;
      }
      const event = trace[index];
      if (event.type === nextEvent.type) add(event.description);
      if (candidates.length >= 2) break;
    }
  }

  // Fill with any other event descriptions.
  for (const event of trace) {
    if (candidates.length >= 2) break;
    if (event === currentEvent || event === nextEvent) continue;
    add(event.description);
  }

  // Fill with safe synthetic distractors.
  add(fallbackDistractor(nextEvent));
  if (candidates.length < 2) add("The simulation stays on the current step.");

  const texts = [correctText, ...candidates.slice(0, 2)];

  // Rotate so the correct answer is not always in the same position.
  const rotation = (stepIndex + lesson.topic.length) % texts.length;
  const rotated = [...texts.slice(rotation), ...texts.slice(0, rotation)];
  const options = rotated.map((text, index) => ({ id: `option-${index}`, text }));
  const correctIndex = rotated.indexOf(correctText);

  return {
    forStep: stepIndex,
    nextStep: nextIndex,
    prompt: `Step ${stepIndex + 1} of ${trace.length}. What happens next?`,
    options,
    correctOptionId: `option-${correctIndex}`,
    explanation: nextEvent.description,
  };
}
