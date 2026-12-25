import type { Lesson, Primitive } from "@/lib/lesson/schema";

/**
 * Queue scene state for the ticket-counter style lessons (Step A4).
 * Replays `enqueue` / `dequeue` / `update` events up to the current step.
 */

export type QueueDisplayItem = {
  id: string;
  label: string;
};

export type QueueSceneState = {
  items: QueueDisplayItem[];
  /** Item joining the back on this step. */
  enteringId: string | null;
  /** Item leaving the front on this step (still shown so the step makes sense). */
  leavingId: string | null;
  served: number | undefined;
};

type InternalItem = {
  id: string;
  value: Primitive;
  label: string;
};

export function deriveQueueState(lesson: Lesson, requestedStep: number): QueueSceneState | null {
  if (!lesson.components.includes("queue")) return null;

  const trace = lesson.trace;
  const stepIndex = Math.min(Math.max(Math.trunc(requestedStep), 0), trace.length - 1);

  const queue: InternalItem[] = [];
  let nextItemId = 0;
  let served: number | undefined;
  let enteringId: string | null = null;
  let leavingId: string | null = null;

  for (let i = 0; i <= stepIndex; i++) {
    const event = trace[i];
    const isCurrent = i === stepIndex;

    if (event.type === "enqueue") {
      const id = `queue-item-${nextItemId++}`;
      const label = event.label ?? String(event.value);
      queue.push({ id, value: event.value, label });
      if (isCurrent) enteringId = id;
    } else if (event.type === "dequeue") {
      if (queue.length === 0) continue;
      let index = queue.findIndex((item) => item.value === event.value);
      if (index === -1) index = 0;
      if (isCurrent) {
        // Keep the leaving person visible on this step so the learner sees who leaves.
        leavingId = queue[index].id;
      } else {
        queue.splice(index, 1);
      }
    } else if (event.type === "update" && event.name === "served" && typeof event.value === "number") {
      served = event.value;
    }
  }

  return {
    items: queue.map((item) => ({ id: item.id, label: item.label })),
    enteringId,
    leavingId,
    served,
  };
}
