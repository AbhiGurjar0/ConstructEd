import type { ComponentId } from "@/lib/lesson/schema";

export type ThumbKind = "recursion" | "array" | "queue";

export function thumbKindFor(components: ComponentId[]): ThumbKind {
  if (components.includes("callTree") || components.includes("callStack")) return "recursion";
  if (components.includes("array")) return "array";
  return "queue";
}
