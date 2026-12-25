"use client";

import { useState, type FormEvent } from "react";
import { inputHelpText, parseInput, stringifyInput } from "@/lib/lesson/input";
import type { InputValue, LessonInput } from "@/lib/lesson/schema";

type Props = {
  input: LessonInput;
  running: boolean;
  error: string | null;
  onRun: (value: InputValue) => void;
};

/** "Change input" box: rebuilds the simulation by running the lesson's real code. */
export default function InputBox({ input, running, error, onRun }: Props) {
  const [draft, setDraft] = useState(() => stringifyInput(input.default));
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseInput(input, draft);
    if (!parsed.ok) {
      setLocalError(parsed.error);
      return;
    }
    setLocalError(null);
    onRun(parsed.value);
  }

  const shownError = localError ?? error;

  return (
    <section className="panel-card" aria-label="Change input">
      <h2>Change input</h2>
      <form className="input-form" onSubmit={handleSubmit}>
        <label className="input-label" htmlFor="lesson-input">
          {input.name}
        </label>
        <input
          id="lesson-input"
          className="input-field"
          type="text"
          inputMode={input.type === "number" ? "numeric" : "text"}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={running}
          aria-invalid={shownError !== null}
          aria-describedby="lesson-input-help"
        />
        <button type="submit" className="btn btn-primary btn-small" disabled={running}>
          {running ? "Running…" : "Run"}
        </button>
      </form>
      <p className="input-help" id="lesson-input-help">
        {inputHelpText(input)}
      </p>
      {shownError ? (
        <p className="input-error" role="alert">
          {shownError}
        </p>
      ) : null}
    </section>
  );
}
