"use client";

import { useEffect, type CSSProperties } from "react";
import type { Lesson } from "@/lib/lesson/schema";
import type { Mark, Tone } from "@/lib/player/diagrams/model";

const TONE_TEXT: Record<Tone, string> = {
  blue: "Standard value",
  mint: "Completed / matched",
  gold: "Current focus",
  purple: "Supporting value",
  muted: "Inactive / dimmed",
  water: "Water",
  red: "Attention",
};

function formatLocal(value: number | number[]) {
  return Array.isArray(value) ? `[${value.join(", ")}]` : String(value);
}

type Props = {
  lesson: Lesson;
  stepIndex: number;
  mark: Mark;
  title?: string;
  style?: CSSProperties;
  onClose: () => void;
};

/** Floating details card shown after clicking a diagram node. */
export default function NodePopup({ lesson, stepIndex, mark, title, style, onClose }: Props) {
  const event = lesson.trace[stepIndex];
  const line = event?.line;
  const code = line ? lesson.code?.[line - 1]?.trim() : undefined;
  const explanation = line ? lesson.lineExplanations?.[line - 1] : undefined;
  const snapshot = event?.type === "update" ? event.snapshot : undefined;
  const locals = snapshot ? Object.entries(snapshot.locals) : [];
  const pointers = snapshot ? Object.entries(snapshot.pointers) : [];

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="node-popup"
      role="dialog"
      aria-label={`Details for node ${mark.value}`}
      style={style}
    >
      <header className="node-popup-head">
        <div>
          <span className="node-popup-kicker">
            Node details · Step {stepIndex + 1} of {lesson.trace.length}
          </span>
          <h3>{mark.value}</h3>
        </div>
        <button
          type="button"
          className="node-popup-close"
          onClick={onClose}
          aria-label="Close node details"
        >
          ✕
        </button>
      </header>

      <dl className="node-popup-grid">
        {mark.index !== undefined && (
          <>
            <dt>Index</dt>
            <dd>#{mark.index}</dd>
          </>
        )}
        <dt>Value</dt>
        <dd>{mark.value}</dd>
        {mark.note && (
          <>
            <dt>Role</dt>
            <dd>
              <span className="node-popup-tag">{mark.note}</span>
            </dd>
          </>
        )}
        {mark.pop !== undefined && (
          <>
            <dt>Pop order</dt>
            <dd>{mark.pop + 1}</dd>
          </>
        )}
        <dt>State</dt>
        <dd>
          <span className={`node-popup-tone tone-${mark.tone}`} aria-hidden="true" />
          {TONE_TEXT[mark.tone]}
        </dd>
        {title && (
          <>
            <dt>View</dt>
            <dd>{title}</dd>
          </>
        )}
      </dl>

      {event && (
        <section className="node-popup-section">
          <h4>At this step</h4>
          <p>{event.description}</p>
          {line !== undefined && (
            <p className="node-popup-code">
              <span>Line {line}</span>
              <code>{code || " "}</code>
            </p>
          )}
          {explanation && <p className="node-popup-note">{explanation}</p>}
        </section>
      )}

      {(locals.length > 0 || pointers.length > 0 || snapshot?.cells) && (
        <section className="node-popup-section">
          <h4>Working state</h4>
          {snapshot?.cells && (
            <p className="node-popup-row">
              <span>Array</span>
              <code>[{snapshot.cells.join(", ")}]</code>
            </p>
          )}
          {locals.map(([name, value]) => (
            <p key={name} className="node-popup-row">
              <span>{name}</span>
              <code>{formatLocal(value)}</code>
            </p>
          ))}
          {pointers.map(([name, value]) => (
            <p key={`pointer-${name}`} className="node-popup-row">
              <span>{name}</span>
              <code>#{value}</code>
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
