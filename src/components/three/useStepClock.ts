"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Lesson } from "@/lib/lesson/schema";

export type StepClock = RefObject<number>;

/** All moving parts of one trace event read the same normalized time. */
export function useStepClock(lesson: Lesson, step: number, seconds: number, connected: boolean) {
  const time = useRef(0);
  useLayoutEffect(() => {
    time.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0;
  }, [lesson, step, connected]);

  // Move meshes at priority -1 before Drei projects labels at priority 0.
  useFrame((_, delta) => {
    if (connected) time.current = Math.min(1, time.current + Math.min(delta, 0.2) / seconds);
  }, -2);
  return time;
}
