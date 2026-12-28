import { TREE_Y_GAP, type CallNode, type Point2 } from "./derive";

export type Bounds = { left: number; right: number; bottom: number; top: number };
export const FOV = 42;
export const QUEUE_GAP = 2.25;
export const EVENT_SECONDS = 1.2;
export const CELL_GAP = 1.13;

// Use the entire trace. The camera must not zoom as the stack grows or shrinks.
export function callLayout(calls: CallNode[], showTree: boolean, showStack: boolean) {
  const left = Math.min(0, ...calls.map(c => c.x));
  const right = Math.max(0, ...calls.map(c => c.x));
  const depth = Math.max(0, ...calls.map(c => c.depth));
  const bottom = -Math.max(1, depth * TREE_Y_GAP / 2);
  const dockY = Math.max(1, depth * TREE_Y_GAP / 2) + TREE_Y_GAP;
  const stackX = showTree ? right + Math.max(4.6, 1.6 * depth) : 0;
  const blockWidth = left === right ? Math.min(4.8, Math.max(1.8, depth * 0.56)) : 1.8;
  const margin = blockWidth / 2 + 0.28;
  const spacing = Math.min(TREE_Y_GAP, 1.06 + depth * 0.08);
  const bounds = {
    left: (showTree ? left : stackX) - margin,
    right: (showStack ? stackX : right) + margin,
    bottom: bottom - 0.95,
    top: dockY + 0.45,
  };
  return { bounds, stackX, spacing, bottom, dockY, showTree, blockWidth };
}
export type CallLayout = ReturnType<typeof callLayout>;

export function queueLayout(capacity: number) {
  const gate = (Math.max(2, capacity) + 1) * QUEUE_GAP / 2 + 0.55;
  return { gate, bounds: { left: -gate - 1, right: gate + 1, bottom: -1.15, top: 2.85 } };
}

export function arrayBounds(length: number): Bounds {
  const half = Math.max(2.25, (length - 1) * CELL_GAP / 2 + 0.72);
  return { left: -half, right: half, bottom: -1, top: 2.6 };
}

// Leave space for the HTML legend, captions and labels, plus the front faces
// of moving blocks. Limit automatic panning to the remaining empty margins.
export function fitView(bounds: Bounds, width: number, height: number) {
  const w = bounds.right - bounds.left;
  const h = bounds.top - bounds.bottom;
  const usableWidth = Math.max(width * 0.62, width - 82);
  const usableHeight = Math.max(height * 0.55, height - 146);
  const unitsPerPixel = Math.max(w / usableWidth, h / usableHeight);
  const distance = Math.max(5, 1.25 + unitsPerPixel * height / (2 * Math.tan(FOV * Math.PI / 360)));
  return {
    x: (bounds.left + bounds.right) / 2,
    y: (bounds.bottom + bounds.top) / 2,
    distance,
    panX: Math.min(w * 0.18, Math.max(0, (usableWidth * unitsPerPixel - w) / 2) + 0.1),
    panY: Math.min(h * 0.15, Math.max(0, (usableHeight * unitsPerPixel - h) / 2) + 0.1),
  };
}

export function phase(time: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// The last part of a push lowers the frame vertically onto the stack.
// A pop follows exactly the same curve backwards.
export function stackPosition(origin: Point2, slot: Point2, progress: number) {
  const across = phase(progress, 0, 0.84);
  const lift = Math.sin(Math.PI * progress);
  return {
    x: origin.x + (slot.x - origin.x) * across,
    y: origin.y + (slot.y - origin.y) * across + 0.85 * lift,
    z: 0.62 * lift,
  };
}

export function queueSlot(index: number, count: number) {
  return (index - (count - 1) / 2) * QUEUE_GAP;
}

// Sample the very same curves that position the moving meshes.
export function trail(position: (progress: number) => Point2 & { z?: number }) {
  return Array.from({ length: 33 }, (_, i): [number, number, number] => {
    const { x, y, z = 0 } = position(i / 32);
    return [x, y, z];
  });
}

export function returnPosition(from: Point2, to: Point2, t: number) {
  return {
    x: from.x + (to.x - from.x) * t + Math.sin(Math.PI * t) * .95,
    y: from.y + (to.y - from.y) * t,
    z: .55,
  };
}

export function rowPosition(from: number, to: number, height: number, t: number) {
  return { x: from + (to - from) * t, y: height * Math.sin(Math.PI * t) };
}
