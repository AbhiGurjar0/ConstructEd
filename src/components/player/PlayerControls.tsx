"use client";

import type { Lesson } from "@/lib/lesson/schema";
import { formatValue } from "@/lib/player/format";
import { SPEEDS, usePlayerStore } from "@/store/player";
import StepTimeline from "./StepTimeline";
import { usePlayerTicker } from "./usePlayerTicker";

function formatInput(value: number | string | number[]): string {
  if (Array.isArray(value)) return `[${value.join(", ")}]`;
  return formatValue(value);
}

function PlaybackStatus({ guided, predictionPending }: { guided: boolean; predictionPending: boolean }) {
  const playing = usePlayerStore(s => s.playing);
  const atEnd = usePlayerStore(s => s.stepIndex >= s.totalSteps - 1);
  const seconds = usePlayerTicker(guided);
  if (atEnd) return <span>Finished</span>;
  if (predictionPending) return <span>Answer prediction below</span>;
  return <span>{playing ? `Playing · Next in ${seconds}s` : "Paused"}</span>;
}

/** Play/Pause, Back, Next, timeline, speed, restart, camera and follow controls. */
export default function PlayerControls({ lesson, predictionPending }: { lesson: Lesson; predictionPending: boolean }) {
  const stepIndex = usePlayerStore((s) => s.stepIndex);
  const playing = usePlayerStore((s) => s.playing);
  const speed = usePlayerStore((s) => s.speed);
  const follow = usePlayerStore((s) => s.follow);
  const inputValue = usePlayerStore((s) => s.inputValue);
  const totalSteps = usePlayerStore((s) => s.totalSteps);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const goTo = usePlayerStore((s) => s.goTo);
  const restart = usePlayerStore((s) => s.restart);
  const setSpeed = usePlayerStore((s) => s.setSpeed);
  const toggleFollow = usePlayerStore((s) => s.toggleFollow);
  const resetCamera = usePlayerStore((s) => s.resetCamera);

  const atStart = stepIndex <= 0;
  const atEnd = stepIndex >= totalSteps - 1;
  const playLabel = atEnd ? "Replay" : playing ? "Pause" : "Play";
  const timeline = usePlayerStore((s) => s.timeline);
  const current = timeline[stepIndex];
  const kind = current?.type === "code" ? "code" : current?.type ?? "step";
  const line = current?.line ? `line ${current.line}` : "";
  const progress = totalSteps > 1 ? Math.round((stepIndex / (totalSteps - 1)) * 100) : 0;

  return (
    <section className="panel-card controls" aria-label="Player controls">
      <div className="step-row">
        <div className="step-line">
          <span className="step-count">
            Step {stepIndex + 1} of {totalSteps}
          </span>
          <span className={`step-kind step-kind-${kind}`} title={line || kind}>
            {kind}{line ? ` · ${line}` : ""}
          </span>
          <PlaybackStatus key={stepIndex} guided={!!lesson.lineExplanations} predictionPending={predictionPending} />
        </div>
        <StepTimeline steps={timeline} stepIndex={stepIndex} goTo={goTo} playing={playing} />
        <div className="step-progress" aria-hidden="true">
          <span>{progress}% complete</span>
          <span>{totalSteps - 1 - stepIndex} steps left</span>
        </div>
      </div>

      <div className="transport">
        <button type="button" className="btn" onClick={restart} aria-label="Restart from step 1">
          ↺ Restart
        </button>
        <button type="button" className="btn" onClick={previous} disabled={atStart} aria-label="Previous step">
          ← Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={togglePlay}
          disabled={totalSteps <= 1 || predictionPending}
        >
          {playLabel === "Play" ? "▶ Play" : playLabel === "Pause" ? "❚❚ Pause" : "↻ Replay"}
        </button>
        <button type="button" className="btn" onClick={next} disabled={atEnd} aria-label="Next step">
          Next →
        </button>
      </div>

      <div className="control-row">
        <span className="control-label">Speed</span>
        <div className="segmented" role="group" aria-label="Playback speed">
          {SPEEDS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={speed === value}
              onClick={() => setSpeed(value)}
            >
              {value}×
            </button>
          ))}
        </div>
        {lesson.input ? (
          <span className="input-chip" title="Simulation input">
            {lesson.input.name} = {formatInput(inputValue)}
          </span>
        ) : null}
      </div>

      <div className="control-row">
        <button
          type="button"
          className="btn btn-small"
          onClick={resetCamera}
          aria-label="Reset camera view"
        >
          Reset camera
        </button>
        <button
          type="button"
          className="btn btn-small"
          onClick={toggleFollow}
          aria-pressed={follow}
        >
          Follow active
        </button>
      </div>

      <p className="controls-hint">
        Keys: Space play/pause · Left/Right step · Home restart
      </p>
    </section>
  );
}
