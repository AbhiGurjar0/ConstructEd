import { z } from "zod";
import type { Lesson } from "@/lib/lesson/schema";
import { deriveSceneState, type CallNode } from "@/lib/player/derive";
import { deriveArrayState } from "@/lib/player/deriveArray";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import { playbackIndex, type PlayerStep } from "@/lib/player/walkthrough";
import { formatArgs, formatValue } from "@/lib/player/format";
import type { ChatMessage, LessonLlm } from "./llm";
import type { AskPick, AskResult } from "./types";

/**
 * "Ask about this moment" (Step A7): the learner clicks a block/cell/person
 * and asks a question. The answer is grounded in the lesson trace and the
 * selected item; uses the server LLM when configured, otherwise a trace answer.
 */

export const AskPickSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("call"), id: z.number().int().positive() }),
  z.strictObject({ kind: z.literal("cell"), index: z.number().int().nonnegative() }),
  z.strictObject({ kind: z.literal("queue"), label: z.string().trim().min(1).max(60) }),
]);

const AnswerSchema = z.object({
  answer: z.string().trim().min(1).max(600),
});

export type AskContext =
  | {
      ok: true;
      label: string;
      /** Grounded answer used when the AI is unavailable. */
      traceAnswer: string;
      /** Structured facts passed to the LLM. */
      details: string;
    }
  | { ok: false; error: string };

function callName(call: CallNode, generic: boolean): string {
  if (!call.name) return generic ? `Step ${call.id}` : `Call ${call.id}`;
  if (generic && call.args.length === 0) return call.name;
  return `${call.name}(${formatArgs(call.args)})`;
}

export function buildAskContext(
  lesson: Lesson, stepIndex: number, pick: AskPick, timeline?: PlayerStep[],
): AskContext {
  const event = (timeline ?? lesson.trace)[stepIndex];
  const sceneIndex = timeline?.[stepIndex]?.traceIndex ?? stepIndex;
  if (!event || sceneIndex < 0) {
    return { ok: false, error: "Step is out of range." };
  }


  if (pick.kind === "call") {
    const state = deriveSceneState(lesson, sceneIndex);
    const call = state.calls.find((item) => item.id === pick.id);
    if (!call) return { ok: false, error: "That block is not visible at this step." };

    const generic = !(
      lesson.components.includes("callTree") || lesson.components.includes("callStack")
    );
    const label = callName(call, generic);
    const parent =
      call.parent !== null ? state.calls.find((item) => item.id === call.parent) : undefined;
    const parentLabel = parent ? callName(parent, generic) : null;
    const status = generic ? call.status : call.isBase ? `base case (${call.status})` : call.status;
    const returned = call.returnValue !== undefined ? formatValue(call.returnValue) : null;

    const startStep = (timeline ? playbackIndex(timeline, call.callStep) : call.callStep) + 1;
    const details = [
      `Selected block: ${label}`,
      `Parent: ${parentLabel ?? "none (top-level)"}`,
      `Started at step ${startStep}`,
      `Status at step ${stepIndex + 1}: ${status}`,
      returned !== null
        ? `Value: ${returned}`
        : call.status === "done"
          ? "Value: returned"
          : "Value: not returned yet",
      `Current step: ${event.description}`,
    ].join("\n");

    const valuePart = returned !== null ? ` and carries the value ${returned}` : "";
    const traceAnswer = parentLabel
      ? `${label} is on screen because it was started at step ${startStep} by ${parentLabel}. It is currently ${status}${valuePart}. At this moment: ${event.description}`
      : `${label} is on screen because it is the top-level step that started at step ${startStep}. It is currently ${status}${valuePart}. At this moment: ${event.description}`;

    return { ok: true, label, traceAnswer, details };
  }

  if (pick.kind === "cell") {
    const values = lesson.data?.array;
    if (!values) return { ok: false, error: "This lesson has no array." };
    if (pick.index < 0 || pick.index >= values.length) {
      return { ok: false, error: "That cell is not in the array." };
    }

    const array = deriveArrayState(lesson, sceneIndex, !!timeline && !!lesson.lineExplanations);
    const state = array?.states[pick.index] ?? "normal";
    const pointers = (array?.pointers ?? [])
      .filter((pointer) => pointer.index === pick.index)
      .map((pointer) => pointer.label);
    const value = array?.values[pick.index] ?? values[pick.index];
    const label = `Cell ${pick.index} (value ${formatValue(value)})`;
    const stateText =
      state === "active"
        ? "being checked right now"
        : state === "found"
          ? "the cell where the search found the target"
          : state === "in-range"
            ? "still inside the active range"
            : state === "ignored"
              ? "outside the remaining range"
              : "part of the array";
    const pointerText =
      pointers.length > 0
        ? `Pointers on this cell: ${pointers.join(", ")}.`
        : "No pointer is on this cell right now.";

    const details = [
      `Selected cell: index ${pick.index}, value ${formatValue(value)}`,
      `State at step ${stepIndex + 1}: ${state} (${stateText})`,
      `Pointers on this cell: ${pointers.length > 0 ? pointers.join(", ") : "none"}`,
      `Current step: ${event.description}`,
    ].join("\n");

    const traceAnswer = `Cell ${pick.index} holds ${formatValue(value)} and is ${stateText}. ${pointerText} At this moment: ${event.description}`;
    return { ok: true, label, traceAnswer, details };
  }

  const queue = deriveQueueState(lesson, sceneIndex);
  if (!queue) return { ok: false, error: "This lesson has no queue." };
  const item = queue.items.find((entry) => entry.label === pick.label);
  if (!item) return { ok: false, error: "That person is not in the queue at this step." };

  const position = queue.items.indexOf(item);
  const isLeaving = queue.leavingId === item.id;
  const isEntering = event.type !== "code" && queue.enteringId === item.id;
  const place = isLeaving
    ? "at the front and leaving on this step"
    : isEntering
      ? "at the back and joining on this step"
      : position === 0
        ? "at the front (next to be served)"
        : `at position ${position + 1} from the front`;
  const order = queue.items.map((entry) => entry.label).join(" -> ");
  const servedText =
    queue.served !== undefined ? `Served so far: ${queue.served}.` : "";

  const details = [
    `Selected person: ${item.label}`,
    `Place at step ${stepIndex + 1}: ${place}`,
    `Queue order (front to back): ${order}`,
    servedText,
    `Current step: ${event.description}`,
  ]
    .filter(Boolean)
    .join("\n");

  const traceAnswer = `${item.label} is ${place}. ${servedText} At this moment: ${event.description}`.trim();
  return { ok: true, label: item.label, traceAnswer, details };
}

function buildAskMessages(
  lesson: Lesson,
  stepIndex: number,
  question: string,
  context: { label: string; details: string },
  timeline?: PlayerStep[],
): ChatMessage[] {
  const trace = (timeline ?? lesson.trace)
    .map((event, index) => `${index + 1}. [${event.type}] ${event.description}`)
    .join("\n")
    .slice(0, 8000);
  const system = [
    "You answer a learner's question about one item they clicked in a 3D lesson.",
    "Use ONLY the lesson details and trace provided. If the material does not answer the question, say what the trace shows without inventing facts.",
    "Reply in 1 to 3 short sentences of plain English, no markdown.",
    'Return JSON only with one key: "answer" (max 600 characters).',
  ].join(" ");
  const user = [
    `Lesson: ${lesson.title} (topic: ${lesson.topic})`,
    `Learner is at step ${stepIndex + 1} of ${(timeline ?? lesson.trace).length}.`,
    `Selected item: ${context.label}`,
    "",
    "Details:",
    context.details,
    "",
    "Full trace:",
    trace,
    "",
    `Learner question: ${question}`,
    "",
    'Return the JSON object now: {"answer": "..."}',
  ].join("\n");
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export async function answerAboutMoment(
  lesson: Lesson,
  stepIndex: number,
  pick: AskPick,
  question: string,
  llm: LessonLlm | null,
  timeline?: PlayerStep[],
): Promise<{ ok: true; result: AskResult } | { ok: false; error: string }> {
  const context = buildAskContext(lesson, stepIndex, pick, timeline);
  if (!context.ok) return { ok: false, error: context.error };

  const fallback: AskResult = {
    source: "trace",
    answer: context.traceAnswer,
    label: context.label,
  };
  if (!llm) return { ok: true, result: fallback };

  try {
    const raw = await llm(buildAskMessages(lesson, stepIndex, question, context, timeline));
    const parsed = AnswerSchema.safeParse(raw);
    if (parsed.success) {
      return {
        ok: true,
        result: { source: "ai", answer: parsed.data.answer, label: context.label },
      };
    }
  } catch {
    // fall back to the grounded trace answer
  }
  return { ok: true, result: fallback };
}
