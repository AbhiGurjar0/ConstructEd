import type { Lesson, Primitive, TraceEvent } from "@/lib/lesson/schema";

/**
 * Scene brain for the Simulate player (Step A3).
 *
 * Pure function: `(lesson, stepIndex) -> SceneState`. It replays only the
 * lesson's `trace` up to the current step, so playing, pausing and stepping
 * backward always show exactly the same result.
 */

export const TREE_X_GAP = 2.4;
export const TREE_Y_GAP = 1.7;

export type CallStatus = "active" | "waiting" | "done";

export type Point2 = { x: number; y: number };

export type CallNode = {
  id: number;
  parent: number | null;
  name: string | null;
  args: Primitive[];
  depth: number;
  status: CallStatus;
  /** A leaf in the full trace: it never starts another call. */
  isBase: boolean;
  returnValue: Primitive | undefined;
  callStep: number;
  returnStep: number | undefined;
  /** Stable tree position (centered at x = 0, root at the top). */
  x: number;
  y: number;
};

export type ReturnToken = {
  callId: number;
  value: Primitive;
  from: Point2;
  to: Point2;
};

export type SceneState = {
  stepIndex: number;
  currentEvent: TraceEvent;
  /** Calls that have started at or before the current step, in call order. */
  calls: CallNode[];
  /** Active calls from bottom to top of the stack. */
  activeStack: number[];
  activeId: number | null;
  /** Present only while the current step is a `return`. */
  token: ReturnToken | null;
};

type RawCall = {
  id: number;
  parent: number | null;
  name: string | null;
  args: Primitive[];
  callStep: number;
  returnValue: Primitive | undefined;
  returnStep: number | undefined;
};

export function deriveSceneState(lesson: Lesson, requestedStep: number): SceneState {
  const trace = lesson.trace;
  const stepIndex = Math.min(Math.max(Math.trunc(requestedStep), 0), trace.length - 1);

  // 1. Read the whole trace once: all calls, return values, base-case leaves.
  const raw = new Map<number, RawCall>();
  const order: number[] = [];
  for (let i = 0; i < trace.length; i++) {
    const event = trace[i];
    if (event.type === "call") {
      if (!raw.has(event.id)) {
        raw.set(event.id, {
          id: event.id,
          parent: event.parent,
          name: event.name ?? null,
          args: event.args,
          callStep: i,
          returnValue: undefined,
          returnStep: undefined,
        });
        order.push(event.id);
      }
    } else if (event.type === "return") {
      const call = raw.get(event.id);
      if (call && call.returnStep === undefined) {
        call.returnValue = event.value;
        call.returnStep = i;
      }
    }
  }

  const parentIds = new Set<number>();
  for (const call of raw.values()) {
    if (call.parent !== null) parentIds.add(call.parent);
  }

  const depths = new Map<number, number>();
  for (const id of order) computeDepth(id, raw, depths);
  const maxDepth = order.reduce((max, id) => Math.max(max, depths.get(id) ?? 0), 0);

  // Positions are computed from the FULL trace so blocks never jump around
  // when new calls appear later.
  const layout = computeLayout(order, raw, depths, maxDepth);

  // 2. Replay events up to the current step to find the active call stack.
  const activeStack: number[] = [];
  for (let i = 0; i <= stepIndex; i++) {
    const event = trace[i];
    if (event.type === "call") {
      activeStack.push(event.id);
    } else if (event.type === "return") {
      const pos = activeStack.lastIndexOf(event.id);
      if (pos !== -1) activeStack.splice(pos, 1);
    }
  }
  const activeId = activeStack.length > 0 ? activeStack[activeStack.length - 1] : null;

  // 3. Build the visible call nodes for this step.
  const calls: CallNode[] = order
    .filter((id) => (raw.get(id)?.callStep ?? Infinity) <= stepIndex)
    .map((id) => {
      const call = raw.get(id)!;
      const done = call.returnStep !== undefined && call.returnStep <= stepIndex;
      const status: CallStatus = done ? "done" : id === activeId ? "active" : "waiting";
      const point = layout.get(id) ?? { x: 0, y: 0 };
      return {
        id,
        parent: call.parent,
        name: call.name,
        args: call.args,
        depth: depths.get(id) ?? 0,
        status,
        isBase: !parentIds.has(id),
        returnValue: done ? call.returnValue : undefined,
        callStep: call.callStep,
        returnStep: call.returnStep,
        x: point.x,
        y: point.y,
      };
    });

  // 4. Moving token for a return step: value travels from the call to its parent.
  const currentEvent = trace[stepIndex];
  let token: ReturnToken | null = null;
  if (currentEvent.type === "return") {
    const call = raw.get(currentEvent.id);
    const from = layout.get(currentEvent.id);
    if (call && from) {
      const parentPoint = call.parent !== null ? layout.get(call.parent) : undefined;
      token = {
        callId: currentEvent.id,
        value: currentEvent.value,
        from,
        to: parentPoint ?? { x: from.x, y: from.y + TREE_Y_GAP },
      };
    }
  }

  return { stepIndex, currentEvent, calls, activeStack, activeId, token };
}

function computeDepth(id: number, raw: Map<number, RawCall>, depths: Map<number, number>): number {
  const cached = depths.get(id);
  if (cached !== undefined) return cached;
  const call = raw.get(id);
  if (!call || call.parent === null || !raw.has(call.parent)) {
    depths.set(id, 0);
    return 0;
  }
  const depth = computeDepth(call.parent, raw, depths) + 1;
  depths.set(id, depth);
  return depth;
}

function computeLayout(
  order: number[],
  raw: Map<number, RawCall>,
  depths: Map<number, number>,
  maxDepth: number,
): Map<number, Point2> {
  const children = new Map<number, number[]>();
  const roots: number[] = [];
  for (const id of order) {
    const call = raw.get(id)!;
    if (call.parent === null) {
      roots.push(id);
    } else {
      const list = children.get(call.parent) ?? [];
      list.push(id);
      children.set(call.parent, list);
    }
  }

  // Leaves get consecutive columns; a parent sits in the middle of its children.
  const leafColumn = new Map<number, number>();
  let nextLeaf = 0;
  const visit = (id: number) => {
    const kids = children.get(id) ?? [];
    if (kids.length === 0) {
      leafColumn.set(id, nextLeaf++);
      return;
    }
    for (const kid of kids) visit(kid);
    const columns = kids.map((kid) => leafColumn.get(kid) ?? 0);
    leafColumn.set(id, (Math.min(...columns) + Math.max(...columns)) / 2);
  };
  for (const root of roots) visit(root);

  const centerColumn = nextLeaf > 0 ? (nextLeaf - 1) / 2 : 0;
  const layout = new Map<number, Point2>();
  for (const id of order) {
    const column = leafColumn.get(id) ?? 0;
    const depth = depths.get(id) ?? 0;
    layout.set(id, {
      x: (column - centerColumn) * TREE_X_GAP,
      y: (maxDepth / 2 - depth) * TREE_Y_GAP,
    });
  }
  return layout;
}
