"use client";

import type { Lesson } from "@/lib/lesson/schema";
import { formatValue } from "@/lib/player/format";
import { SPEEDS, usePlayerStore } from "@/store/player";

function formatInput(value: number | string | number[]): string {
  if (Array.isArray(value)) return `[${value.join(", ")}]`;
  return formatValue(value);
}

/** Play/Pause, Back, Next, timeline, speed, restart, camera and follow controls. */
export default function PlayerControls({ lesson }: { lesson: Lesson }) {
  const stepIndex = usePlayerStore((s) => s.stepIndex);
  const playing = usePlayerStore((s) => s.playing);
  const speed = usePlayerStore((s) => s.speed);
  const follow = usePlayerStore((s) => s.follow);
  const inputValue = usePlayerStore((s) => s.inputValue);
  const totalSteps = lesson.trace.length;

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
  const sliderMax = Math.max(totalSteps - 1, 0);

  return (
    <section className="panel-card controls" aria-label="Player controls">
      <div className="step-row">
        <div className="step-line">
          <span className="step-count">
            Step {stepIndex + 1} of {totalSteps}
          </span>
          <span>{playing ? "Playing" : "Paused"}</span>
        </div>
        <input
          className="timeline"
          type="range"
          min={0}
          max={sliderMax}
          step={1}
          value={Math.min(stepIndex, sliderMax)}
          onChange={(event) => goTo(Number(event.target.value))}
          aria-label="Timeline"
          aria-valuetext={`Step ${stepIndex + 1} of ${totalSteps}`}
        />
      </div>

      <div className="transport">
        <button type="button" className="btn" onClick={restart} aria-label="Restart from step 1">
          Restart
        </button>
        <button type="button" className="btn" onClick={previous} disabled={atStart}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={togglePlay}
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className="btn" onClick={next} disabled={atEnd}>
          Next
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
