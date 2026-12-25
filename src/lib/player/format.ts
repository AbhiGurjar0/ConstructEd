import type { Primitive } from "@/lib/lesson/schema";

/** Small display helper for trace values: 3 -> "3", "A" -> "\"A\"", null -> "null". */
export function formatValue(value: Primitive): string {
  if (value === null) return "null";
  if (typeof value === "string") return `"${value}"`;
  return String(value);
}

export function formatArgs(args: Primitive[]): string {
  return args.map(formatValue).join(", ");
}
