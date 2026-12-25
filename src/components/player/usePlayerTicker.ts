"use client";

import { useEffect } from "react";
import { usePlayerStore } from "@/store/player";

/** Step duration at 1x speed (milliseconds). */
const STEP_MS = 1500;

/** Advances the player automatically while playing, at the chosen speed. */
export function usePlayerTicker(): void {
  const playing = usePlayerStore((s) => s.playing);
  const speed = usePlayerStore((s) => s.speed);
  const next = usePlayerStore((s) => s.next);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(next, STEP_MS / speed);
    return () => window.clearInterval(id);
  }, [playing, speed, next]);
}

/** Keyboard controls: Space = play/pause, Left/Right = step, Home = restart. */
export function usePlayerShortcuts(): void {
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const restart = usePlayerStore((s) => s.restart);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "BUTTON" ||
          target.tagName === "A" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        togglePlay();
      } else if (event.code === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.code === "ArrowLeft") {
        event.preventDefault();
        previous();
      } else if (event.code === "Home") {
        event.preventDefault();
        restart();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, next, previous, restart]);
}
