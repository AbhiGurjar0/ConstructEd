"use client";

import type { Lesson } from "@/lib/lesson/schema";

type Props = {
  lesson: Lesson;
  currentLine: number | undefined;
};

/** Code panel with the line for the current step highlighted (marker + text, not colour alone). */
export default function CodePanel({ lesson, currentLine }: Props) {
  if (!lesson.code) return null;

  return (
    <section className="panel-card" aria-label="Code">
      <h2>Code</h2>
      <ol className="code-lines">
        {lesson.code.map((line, index) => {
          const lineNumber = index + 1;
          const active = currentLine === lineNumber;
          return (
            <li
              key={lineNumber}
              className={active ? "code-line active" : "code-line"}
              aria-current={active ? "step" : undefined}
            >
              <span className="code-marker" aria-hidden="true">
                {active ? "→" : ""}
              </span>
              <span className="code-number" aria-hidden="true">
                {lineNumber}
              </span>
              <code>{line.length > 0 ? line : " "}</code>
              {active ? <span className="sr-only">current line</span> : null}
            </li>
          );
        })}
      </ol>
      {currentLine !== undefined ? (
        <p className="code-hint">Line {currentLine} is running now</p>
      ) : null}
    </section>
  );
}
