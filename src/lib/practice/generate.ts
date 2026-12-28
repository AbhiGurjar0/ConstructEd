import type { Lesson, Primitive } from "@/lib/lesson/schema";
import type { CallNode } from "@/lib/player/derive";
import { deriveSceneState } from "@/lib/player/derive";
import { deriveArrayState } from "@/lib/player/deriveArray";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import { formatArgs, formatValue } from "@/lib/player/format";
import type { ScenePick } from "./types";

export type PracticeAnswer =
  | { kind: "call"; ids: number[] }
  | { kind: "cell"; indices: number[] }
  | { kind: "queue"; labels: string[] };

export type PracticeQuestion = {
  id: string;
  prompt: string;
  /** Trace step shown while the learner thinks about the answer. */
  sceneStep: number;
  /** Replay animation runs from replayFrom to replayTo (one step at a time). */
  replayFrom: number;
  replayTo: number;
  answer: PracticeAnswer;
  explanation: string;
};

/** Check a click in the 3D scene against a question's accepted answers. */
export function isCorrectPick(question: PracticeQuestion, pick: ScenePick): boolean {
  if (question.answer.kind === "call") {
    return pick.kind === "call" && question.answer.ids.includes(pick.id);
  }
  if (question.answer.kind === "cell") {
    return pick.kind === "cell" && question.answer.indices.includes(pick.index);
  }
  return pick.kind === "queue" && question.answer.labels.includes(pick.label);
}

function callLabel(call: CallNode): string {
  return call.name ? `${call.name}(${formatArgs(call.args)})` : `call ${call.id}`;
}

function show(value: Primitive | undefined): string {
  return value === undefined ? "?" : formatValue(value);
}

/**
 * Build 3–5 practice questions straight from a lesson's trace (Step A5).
 * Every question is answered by clicking a call block, array cell or person in the queue.
 */
export function buildPracticeQuestions(lesson: Lesson): PracticeQuestion[] {
  if (lesson.components.includes("callTree") || lesson.components.includes("callStack")) {
    return buildRecursionQuestions(lesson);
  }
  if (lesson.data?.questions) {
    return lesson.data.questions.map(({ index, prompt, explanation }, i) => {
      const target = lesson.trace.findIndex(event => event.type === "update" && event.snapshot &&
        Object.values(event.snapshot.pointers).includes(index));
      const replayTo = target < 0 ? Math.min(3, lesson.trace.length - 1) : target;
      return {
        id: lesson.topic + "-" + i, prompt, explanation,
        sceneStep: 0, replayFrom: Math.max(0, replayTo - 3), replayTo,
        answer: { kind: "cell", indices: [index] },
      };
    });
  }
  if (lesson.data?.array) return buildArrayQuestions(lesson);
  if (lesson.components.includes("queue")) return buildQueueQuestions(lesson);
  return [];
}

function buildRecursionQuestions(lesson: Lesson): PracticeQuestion[] {
  const lastStep = lesson.trace.length - 1;
  const finalState = deriveSceneState(lesson, lastStep);
  const calls = finalState.calls;
  const questions: PracticeQuestion[] = [];

  const base = calls.find((call) => call.isBase);
  if (base) {
    questions.push({
      id: "base-case",
      prompt: "Which call is the base case — the call that stops the recursion?",
      sceneStep: lastStep,
      replayFrom: 0,
      replayTo: base.callStep,
      answer: { kind: "call", ids: [base.id] },
      explanation: `${callLabel(base)} is the base case because it does not call another function.`,
    });
  }

  const returnEvents = lesson.trace.flatMap((event, index) =>
    event.type === "return" ? [{ event, index }] : [],
  );
  const nextReturn =
    returnEvents.find(({ event }) => (base ? event.id !== base.id : true)) ?? returnEvents[0];
  if (nextReturn) {
    const returning = calls.find((call) => call.id === nextReturn.event.id);
    if (returning) {
      const sceneStep = Math.max(0, nextReturn.index - 1);
      questions.push({
        id: "next-return",
        prompt: "Which call will return next from the current state?",
        sceneStep,
        replayFrom: sceneStep,
        replayTo: nextReturn.index,
        answer: { kind: "call", ids: [returning.id] },
        explanation: `${callLabel(returning)} is the active call on top of the stack, so it returns next.`,
      });
    }
  }

  const child = calls.find((call) => call.parent !== null && call.id !== base?.id);
  if (child && child.parent !== null) {
    const parent = calls.find((call) => call.id === child.parent);
    if (parent) {
      questions.push({
        id: "parent-call",
        prompt: `Which call is the parent of ${callLabel(child)}?`,
        sceneStep: lastStep,
        replayFrom: Math.max(0, child.callStep - 1),
        replayTo: child.callStep,
        answer: { kind: "call", ids: [parent.id] },
        explanation: `${callLabel(child)} was started by ${callLabel(parent)}.`,
      });
    }
  }

  return questions;
}

function buildArrayQuestions(lesson: Lesson): PracticeQuestion[] {
  const values = lesson.data?.array;
  if (!values || values.length === 0) return [];
  const trace = lesson.trace;
  const questions: PracticeQuestion[] = [];

  // Q1: which index is checked first (before the mid update reveals it).
  const firstMidIndex = trace.findIndex(
    (event) => event.type === "update" && event.name === "mid",
  );
  if (firstMidIndex > 0) {
    const midEvent = trace[firstMidIndex];
    if (midEvent.type === "update" && typeof midEvent.value === "number") {
      questions.push({
        id: "first-mid",
        prompt: "The whole array is in range. Which index will binary search check first?",
        sceneStep: firstMidIndex - 1,
        replayFrom: firstMidIndex - 1,
        replayTo: firstMidIndex,
        answer: { kind: "cell", indices: [midEvent.value] },
        explanation: `mid = (lo + hi) // 2 = ${midEvent.value}, so index ${midEvent.value} is checked first.`,
      });
    }
  }

  // Q2: after the first non-equal comparison, which cells stay in range?
  const decisive = trace.flatMap((event, index) =>
    event.type === "compare" && (event.outcome === "less" || event.outcome === "greater")
      ? [{ event, index }]
      : [],
  )[0];

  if (decisive) {
    const before = deriveArrayState(lesson, Math.max(0, decisive.index - 1));
    const lo = before?.pointers.find((pointer) => pointer.label === "lo")?.index ?? 0;
    const hi = before?.pointers.find((pointer) => pointer.label === "hi")?.index ?? values.length - 1;
    const midIdx =
      before?.pointers.find((pointer) => pointer.label === "mid")?.index ??
      decisive.event.indices[0] ??
      0;

    const kept: number[] = [];
    if (decisive.event.outcome === "less") {
      for (let index = midIdx + 1; index <= hi; index++) kept.push(index);
    } else {
      for (let index = lo; index < midIdx; index++) kept.push(index);
    }

    if (kept.length > 0) {
      const value = decisive.event.values[0];
      const target = decisive.event.target;
      questions.push({
        id: "keep-half",
        prompt: `Index ${midIdx} holds ${show(value)}. The target is ${show(target)}. Click any cell that stays in range after this comparison.`,
        sceneStep: Math.max(0, decisive.index - 1),
        replayFrom: Math.max(0, decisive.index - 1),
        replayTo: Math.min(trace.length - 1, decisive.index + 1),
        answer: { kind: "cell", indices: kept },
        explanation:
          decisive.event.outcome === "less"
            ? `${show(value)} is less than ${show(target)}, so the left half is thrown away and lo moves to ${midIdx + 1}.`
            : `${show(value)} is greater than ${show(target)}, so the right half is thrown away and hi moves to ${midIdx - 1}.`,
      });
    }
  }

  // Q3: after the range narrows, which index is checked next?
  const nextMidIndex = decisive
    ? trace.findIndex(
        (event, index) =>
          index > decisive.index + 1 &&
          event.type === "update" &&
          event.name === "mid",
      )
    : -1;
  if (nextMidIndex > 0) {
    const nextMidEvent = trace[nextMidIndex];
    if (nextMidEvent.type === "update" && typeof nextMidEvent.value === "number") {
      const before = deriveArrayState(lesson, nextMidIndex - 1);
      const lo = before?.pointers.find((pointer) => pointer.label === "lo")?.index;
      const hi = before?.pointers.find((pointer) => pointer.label === "hi")?.index;
      questions.push({
        id: "next-mid",
        prompt: "The range has been narrowed. Which index will binary search check next?",
        sceneStep: nextMidIndex - 1,
        replayFrom: nextMidIndex - 1,
        replayTo: nextMidIndex,
        answer: { kind: "cell", indices: [nextMidEvent.value] },
        explanation: `mid = ${
          lo !== undefined && hi !== undefined ? `(${lo} + ${hi}) // 2 = ` : ""
        }${nextMidEvent.value}, so index ${nextMidEvent.value} is checked next.`,
      });
    }
  }

  return questions.slice(0, 5);
}

function buildQueueQuestions(lesson: Lesson): PracticeQuestion[] {
  const questions: PracticeQuestion[] = [];
  for (let step = 0; step < lesson.trace.length && questions.length < 3; step++) {
    const state = deriveQueueState(lesson, step);
    if (!state || state.items.length < 2) continue;
    const front = state.items[0];
    if (front.id === state.enteringId || front.id === state.leavingId) continue;
    questions.push({
      id: `front-${step}`,
      prompt: "Which person is at the front of the queue (next to be served)?",
      sceneStep: step,
      replayFrom: step,
      replayTo: Math.min(lesson.trace.length - 1, step + 1),
      answer: { kind: "queue", labels: [front.label] },
      explanation: `${front.label} is at the front, so they are served next (first in, first out).`,
    });
  }
  return questions;
}
