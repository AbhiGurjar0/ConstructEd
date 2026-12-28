"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { PlayerStep } from "@/lib/player/walkthrough";

const MAX_TICKS = 32;

/** Show the main scene changes (calls, comparisons, updates) as markers. */
function tickSteps(steps: PlayerStep[]): number[] {
  const last = steps.length - 1;
  if (last < 1) return [];
  const events = steps.flatMap((step, index) =>
    step.type !== "code" && index > 0 && index < last ? [index] : []);
  if (events.length === 0) {
    const stride = Math.max(1, Math.ceil(last / 8));
    const fallback: number[] = [];
    for (let i = stride; i < last; i += stride) fallback.push(i);
    return fallback;
  }
  if (events.length <= MAX_TICKS) return events;
  const stride = Math.ceil(events.length / MAX_TICKS);
  return events.filter((_, index) => index % stride === 0);
}

type Props = {
  steps: PlayerStep[];
  stepIndex: number;
  goTo: (index: number) => void;
  playing: boolean;
};

/** Smooth, scrubbable step timeline with scene-change markers and a live bubble. */
export default function StepTimeline({ steps, stepIndex, goTo, playing }: Props) {
  const total = steps.length;
  const max = Math.max(total - 1, 1);
  const ratio = total <= 1 ? 0 : Math.min(1, Math.max(0, stepIndex / max));
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const step = steps[stepIndex];
  const ticks = tickSteps(steps);
  const label = step?.type === "code" ? "code" : step?.type ?? "step";
  const line = step?.line ? ` · line ${step.line}` : "";
  const bubbleLeft = Math.min(86, Math.max(14, ratio * 100));

  function seekToPointer(clientX: number) {
    const track = trackRef.current;
    if (!track || total <= 1) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const position = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    goTo(Math.round(position * max));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (total <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    const tick = (event.target as HTMLElement).closest<HTMLElement>("[data-tick]");
    if (tick?.dataset.tick !== undefined) {
      goTo(Number(tick.dataset.tick));
    } else {
      seekToPointer(event.clientX);
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    seekToPointer(event.clientX);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (total <= 1) return;
    let target: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") target = stepIndex + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") target = stepIndex - 1;
    else if (event.key === "PageUp") target = stepIndex + 10;
    else if (event.key === "PageDown") target = stepIndex - 10;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = max;
    if (target === null) return;
    event.preventDefault();
    goTo(Math.min(Math.max(target, 0), max));
  }

  return (
    <div className="stepper" data-dragging={dragging} data-playing={playing && !dragging}>
      <div
        ref={trackRef}
        className="stepper-track"
        role="slider"
        tabIndex={total > 1 ? 0 : -1}
        aria-label="Lesson timeline"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={stepIndex + 1}
        aria-valuetext={`Step ${stepIndex + 1} of ${total}, ${label}${line}`}
        aria-disabled={total <= 1}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
      >
        <span className="stepper-rail" aria-hidden="true" />
        <span className="stepper-fill" aria-hidden="true" style={{ width: `${ratio * 100}%` }} />
        {ticks.map((index) => (
          <span
            key={index}
            className={`stepper-tick${index === stepIndex ? " is-current" : ""}`}
            data-tick={index}
            data-tip={`Step ${index + 1}`}
            aria-hidden="true"
            style={{ left: `${(index / max) * 100}%` }}
          />
        ))}
        <span className="stepper-thumb" aria-hidden="true" style={{ left: `${ratio * 100}%` }} />
      </div>
      <span className="stepper-bubble" aria-hidden="true" style={{ left: `${bubbleLeft}%` }}>
        Step {stepIndex + 1} · {label}{line}
      </span>
    </div>
  );
}
