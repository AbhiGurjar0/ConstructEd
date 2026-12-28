"use client";

import { useEffect, useRef, useState } from "react";
import type { Lesson, TraceEvent } from "@/lib/lesson/schema";
import type { ReadingStep } from "@/lib/player/walkthrough";
import { usePlayerStore } from "@/store/player";

type Props = {
  lesson: Lesson;
  event: TraceEvent | ReadingStep;
};

export default function CodePanel({ lesson, event }: Props) {
  const { code, lineExplanations } = lesson;
  const [reading, setReading] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const pause = usePlayerStore(s => s.pause);
  const line = reading ?? event.line;
  const inspecting = line !== event.line;

  useEffect(() => usePlayerStore.subscribe((state, previous) => {
    if (state.playing || state.stepIndex !== previous.stepIndex || state.timeline !== previous.timeline) {
      setReading(null);
    }
  }), []);

  useEffect(() => {
    const container = list.current;
    if (!container || !line) return;
    const row = container.children[line - 1] as HTMLElement | undefined;
    if (!row) return;
    function keepVisible() {
      if (!container || !row) return;
      const top = row.offsetTop;
      if (top < container.scrollTop || top + row.offsetHeight > container.scrollTop + container.clientHeight) {
        container.scrollTop = top - (container.clientHeight - row.offsetHeight) / 2;
      }
    }
    keepVisible();
    const observer = new ResizeObserver(keepVisible);
    observer.observe(container);
    return () => observer.disconnect();
  }, [line]);

  if (!code) return null;

  return (
    <section className={lineExplanations ? "panel-card guided-code" : "panel-card"} aria-label="Code">
      <div className="now-head">
        <h2>{lineExplanations ? "Code walkthrough" : "Code"}</h2>
        {line && (
          <span className="line-badge">
            {inspecting ? "Reading line" : "Line"} {line} of {code.length}
          </span>
        )}
      </div>
      {lineExplanations && (
        <>
          <div className="line-guide" aria-live="polite" aria-atomic="true">
            {line && (
              <>
                <code><span className="sr-only">Line {line}. </span>{code[line - 1]?.trim()}</code>
                <p>{lineExplanations[line - 1]}</p>
              </>
            )}
            {inspecting ? (
              <button className="btn btn-small" type="button" onClick={() => setReading(null)}>
                Back to {event.line ? `line ${event.line}` : "current step"}
              </button>
            ) : (
              <p className="line-example">
                <strong>{line === code.length ? "Result" : "This run"}</strong>
                {event.description}
              </p>
            )}
          </div>
          <p className="code-hint">Select any line to pause and see what it means.</p>
        </>
      )}
      <ol className="code-lines" ref={list} aria-label="Source code">
        {code.map((source, index) => {
          const number = index + 1;
          const active = event.line === number;
          const selected = line === number;
          const contents = (
            <>
              <span className="code-marker" aria-hidden="true">{active ? "→" : ""}</span>
              <span className="code-number">{number}</span>
              <code>{source || " "}</code>
            </>
          );
          return (
            <li key={number} aria-current={active ? "step" : undefined}>
              {lineExplanations ? (
                <button
                  type="button"
                  className={selected ? "code-line active" : "code-line"}
                  aria-pressed={selected}
                  aria-label={`Explain line ${number}. ${source.trim()}`}
                  onClick={() => {
                    pause();
                    setReading(active ? null : number);
                  }}
                >
                  {contents}
                </button>
              ) : (
                <div className={active ? "code-line active" : "code-line"}>{contents}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
