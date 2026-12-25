import type { CallStatus } from "./derive";

/** One colour per call state. Text labels always accompany colour. */
export const CALL_COLORS = {
  active: "#f59e0b",
  waiting: "#64748b",
  done: "#14b8a6",
  base: "#a855f7",
} as const;

export function callColor(status: CallStatus, isBase: boolean): string {
  return isBase ? CALL_COLORS.base : CALL_COLORS[status];
}
