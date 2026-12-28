import { z } from "zod";
import type { Lesson } from "@/lib/lesson/schema";
import { formatValue } from "@/lib/player/format";
import type { ChatMessage, LessonLlm } from "./llm";
import type { MistakeResult } from "./types";

/**
 * Mistake finder (Step A7): names the likely misunderstanding at the current
 * step, gives a short tip, and picks a step to replay. Uses the server LLM when
 * configured; otherwise returns a grounded step-based hint.
 */

const MistakeReplySchema = z.object({
  misunderstanding: z.string().trim().min(1).max(300),
  tip: z.string().trim().min(1).max(300),
  replayStep: z.number().int(),
});

export type MistakeHeuristic = Omit<MistakeResult, "source">;

function show(value: number | string | boolean | null | undefined): string {
  if (value === undefined) return "?";
  return formatValue(value);
}

export function buildHeuristicMistake(lesson: Lesson, rawStepIndex: number): MistakeHeuristic {
  const stepIndex = Math.min(
    Math.max(Math.trunc(rawStepIndex), 0),
    Math.max(lesson.trace.length - 1, 0),
  );
  const event = lesson.trace[stepIndex];
  const recursion =
    lesson.components.includes("callTree") || lesson.components.includes("callStack");

  if (!event) {
    return {
      misunderstanding: "A common mistake is skipping past the step before checking what changed.",
      tip: "Step through the lesson one step at a time and watch which item changes.",
      replayStep: stepIndex,
    };
  }

  if (event.type === "update" && event.snapshot) {
    return {
      misunderstanding: "A pointer marks a position in the input. A working array can use different positions.",
      tip: lesson.lineExplanations?.[(event.line ?? 1) - 1] ?? event.description,
      replayStep: stepIndex,
    };
  }

  switch (event.type) {
    case "call":
      return {
        misunderstanding: recursion
          ? "A common mistake is thinking a new call replaces the call that is already running. In fact the current call waits until the new call finishes."
          : "A common mistake is thinking a new block replaces the previous block. Each block stays connected to the parent step that started it.",
        tip: recursion
          ? "Watch the stack: the new block goes on top, and the call below it becomes dim while it waits."
          : "Watch the tree: the new block drops in below the block that started it.",
        replayStep: stepIndex,
      };

    case "return":
      return {
        misunderstanding: recursion
          ? "A common mistake is thinking calls return in the order they were made. The deepest active call finishes first, and each parent resumes after its child returns."
          : "A common mistake is thinking a step's value skips its parent. The value travels back to the step that started it.",
        tip: recursion
          ? "Watch the value token travel up to the parent call before the parent returns."
          : "Watch the value token move up to the parent block.",
        replayStep: stepIndex,
      };

    case "compare": {
      const index = event.indices[0] ?? 0;
      const valueText = show(event.values[0]);
      const targetText = show(event.target);
      if (event.outcome === "less") {
        return {
          misunderstanding: `A common mistake is keeping the wrong half. When the value ${valueText} is smaller than the target ${targetText}, the target can only be on the right.`,
          tip: `Discard everything up to index ${index} and move lo to ${index + 1}.`,
          replayStep: stepIndex,
        };
      }
      if (event.outcome === "greater") {
        return {
          misunderstanding: `A common mistake is keeping the wrong half. When the value ${valueText} is larger than the target ${targetText}, the target can only be on the left.`,
          tip: `Discard everything from index ${index} onward and move hi to ${index - 1}.`,
          replayStep: stepIndex,
        };
      }
      return {
        misunderstanding: "A common mistake is continuing the search after finding a match.",
        tip: `Index ${index} equals the target, so the search stops here.`,
        replayStep: stepIndex,
      };
    }

    case "update": {
      if (event.name === "lo") {
        return {
          misunderstanding:
            "A common mistake is moving the left edge too little or too far. After the middle value is smaller than the target, lo must move past the middle.",
          tip: `lo moves to ${show(event.value)}, throwing away the left half.`,
          replayStep: stepIndex,
        };
      }
      if (event.name === "hi") {
        return {
          misunderstanding:
            "A common mistake is moving the right edge too little or too far. After the middle value is larger than the target, hi must move before the middle.",
          tip: `hi moves to ${show(event.value)}, throwing away the right half.`,
          replayStep: stepIndex,
        };
      }
      if (event.name === "mid") {
        return {
          misunderstanding:
            "A common mistake is picking the wrong middle cell. mid is always the middle of the current lo..hi range.",
          tip: `At this step mid = ${show(event.value)}. Watch the mid pointer jump to that cell.`,
          replayStep: stepIndex,
        };
      }
      if (event.name === "served") {
        return {
          misunderstanding:
            "A common mistake is thinking the counter can serve someone from the back of the line. The counter always serves whoever has waited longest at the front.",
          tip: `Served count is now ${show(event.value)}. The person at the front was served first.`,
          replayStep: stepIndex,
        };
      }
      if (event.name === "result") {
        return {
          misunderstanding:
            event.value === -1
              ? "A common mistake is expecting more steps when the search range is already empty."
              : "A common mistake is forgetting to stop once every step has finished.",
          tip:
            event.value === -1
              ? "lo has passed hi, so the target is not in the array and the search returns -1."
              : `The final result is ${show(event.value)}.`,
          replayStep: stepIndex,
        };
      }
      return {
        misunderstanding: `A common mistake is misreading how ${event.name} changes at this step.`,
        tip: `At this step ${event.name} becomes ${show(event.value)}.`,
        replayStep: stepIndex,
      };
    }

    case "enqueue":
      return {
        misunderstanding:
          "A common mistake is treating a queue like a stack and adding new people to the front.",
        tip: "New people always join at the back; the front stays the person who has waited longest.",
        replayStep: stepIndex,
      };

    case "dequeue":
      return {
        misunderstanding:
          "A common mistake is serving the newest person first. A queue serves the person at the front (first in, first out).",
        tip: "Watch the front person leave while everyone behind moves one place forward.",
        replayStep: stepIndex,
      };

    case "move":
      return {
        misunderstanding: "A common mistake is losing track of where an item moved from and to.",
        tip: `At this step the item moves from ${event.from} to ${event.to}.`,
        replayStep: stepIndex,
      };
  }
}

function traceSummary(lesson: Lesson): string {
  return lesson.trace
    .map((event, index) => `${index + 1}. [${event.type}] ${event.description}`)
    .join("\n")
    .slice(0, 8000);
}

export function buildMistakeMessages(lesson: Lesson, stepIndex: number): ChatMessage[] {
  const current = lesson.trace[stepIndex];
  const system = [
    "You help a learner who is using Concept3D, a 3D lesson player.",
    "At the learner's current step, name the most likely misunderstanding they could have right now, give one short tip that fixes it, and pick a step to replay that shows the correct idea.",
    "Base everything only on the lesson trace below. Never invent facts. Use plain English and no markdown.",
    'Return JSON only with keys: "misunderstanding" (1-2 sentences, max 300 characters), "tip" (max 300 characters), "replayStep" (a 1-based step number from the trace).',
  ].join(" ");
  const user = [
    `Lesson: ${lesson.title} (topic: ${lesson.topic})`,
    `Current step: ${stepIndex + 1} of ${lesson.trace.length}`,
    `Current step text: ${current?.description ?? ""}`,
    "",
    "Full trace:",
    traceSummary(lesson),
    "",
    "Return the JSON object now.",
  ].join("\n");
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export async function findMistake(
  lesson: Lesson,
  stepIndex: number,
  llm: LessonLlm | null,
): Promise<MistakeResult> {
  const fallback = buildHeuristicMistake(lesson, stepIndex);
  if (!llm) return { source: "heuristic", ...fallback };

  try {
    const raw = await llm(buildMistakeMessages(lesson, stepIndex));
    const parsed = MistakeReplySchema.safeParse(raw);
    if (parsed.success) {
      const stepNumber = parsed.data.replayStep;
      if (stepNumber >= 1 && stepNumber <= lesson.trace.length) {
        return {
          source: "ai",
          misunderstanding: parsed.data.misunderstanding,
          tip: parsed.data.tip,
          replayStep: stepNumber - 1,
        };
      }
    }
  } catch {
    // fall through to the grounded heuristic
  }
  return { source: "heuristic", ...fallback };
}
