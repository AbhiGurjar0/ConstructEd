"use client";

import { useEffect, useRef, useState } from "react";
import { startCountdown, stepDuration } from "@/lib/player/playback";
import { usePlayerStore } from "@/store/player";

/** PlaybackStatus mounts once per step, so seeking discards the old deadline. */
export function usePlayerTicker(guided: boolean): number {
  const playing = usePlayerStore(s => s.playing);
  const speed = usePlayerStore(s => s.speed);
  const next = usePlayerStore(s => s.next);
  const current = usePlayerStore(s => s.timeline[s.stepIndex]);
  const duration = stepDuration(current, guided);
  const remaining = useRef(duration);
  const [seconds, setSeconds] = useState(Math.ceil(duration / speed / 1000));

  useEffect(() => {
    remaining.current = duration;
  }, [current, duration]);

  useEffect(() => {
    if (!playing) return;
    const stop = startCountdown(remaining.current, speed, setSeconds, next);
    return () => { remaining.current = stop(); };
  }, [playing, speed, next, current, duration]);
  return seconds;
}

/** Keyboard controls: Space = play/pause, Left/Right = step, Home = restart. */
export function usePlayerShortcuts(): void {
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const restart = usePlayerStore((s) => s.restart);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // A focused control (such as the step timeline) already handled this key.
      if (event.defaultPrevented) return;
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
