"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { deriveExecution, displayValue, type Execution } from "@/lib/player/execution";
import type { PlayerStep } from "@/lib/player/walkthrough";
import { usePlayerStore } from "@/store/player";
import { transfers } from "@/lib/player/transfers";
import ValuePaths from "./ValuePaths";
import styles from "./execution.module.css";

function LinkArrow({ value }: { value?: string }) {
  return <span className={styles.link} aria-hidden="true"><i>{value}</i></span>;
}

function FunctionDiagram({ state, lines }: { state: Execution; lines: number }) {
  const frame = state.frames.at(-1);
  const signature = `${state.name}(${state.parameters.join(", ")})`;
  return (
    <div className={styles.diagram}>
      <h2>{frame ? "Pass the input into a new call" : "How a function gets its name"}</h2>
      <div className={styles.pair}>
        <div className={styles.origin}>
          <span>{frame ? "Caller" : "Outer scope"}</span>
          <code>{frame ? displayValue(frame.locals[0].value) : state.name}</code>
          <small>{frame ? "Input value" : "Function name"}</small>
        </div>
        <LinkArrow value={frame && displayValue(frame.locals[0].value)} />
        <div className={styles.functionBox}>
          <span>{frame ? "Call stack · Frame 1" : "Function object"}</span>
          <code>{frame ? frame.title : signature}</code>
          <div className={styles.paper}>
            {frame ? <code>{frame.locals[0].name} = {displayValue(frame.locals[0].value)}</code> : (
              <>
                <div aria-hidden="true" className={styles.codeIcon}><i /><i /><i /></div>
                <small>Body · lines 2–{lines - 1}</small>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Memory({ state, step, index }: { state: Execution; step: PlayerStep; index: number }) {
  const frame = state.frames.at(-1);
  const locals = frame?.locals ?? [];
  const bindings = state.removed ? [...locals, state.removed] : locals;
  const result = step.type === "update" && step.snapshot ? state.flow[2]
    : step.type === "return" || step.type === "update" ? displayValue(step.value)
    : step.type === "code" && step.effect?.kind === "evaluate" ? displayValue(step.effect.value)
    : step.type === "compare" && step.outcome === "equal" ? String(step.indices[0]) : undefined;

  return (
    <div className={styles.memory} aria-label="Current operation and memory" role="group">
      <div data-flow className={styles.flow} key={index}>
        <strong>{state.action}</strong>
        <code data-port="source">{state.flow[0]}</code>
        <LinkArrow />
        <code data-port="operation">{state.flow[1]}</code>
        <LinkArrow value={result && result.length <= 7 ? result : undefined} />
        <code data-port="result">{state.flow[2]}</code>
      </div>
      {frame ? (
        <div data-slots className={styles.slots}>
          {state.frames.length > 1 && (
            <div className={styles.saved}>
              <small>Waiting calls · saved n</small>
              <div>
                {state.frames.slice(0, -1).map((saved, position) => (
                  <code key={position} title={saved.title}>{displayValue(saved.locals[0].value)}</code>
                ))}
              </div>
            </div>
          )}
          {bindings.map(binding => {
            const { name, role, value } = binding;
            const changed = state.changed.includes(name);
            const before = changed ? state.previous : undefined;
            const ended = binding === state.removed;
            const reading = state.reads.includes(name);
            const status = ended ? "Expired" : changed ? before !== undefined ? "Updated" : "New" : reading ? "Read" : "";
            return (
              <div key={name} data-slot={name} className={styles.slot} data-changed={changed} data-ended={ended} data-reading={reading && !changed}>
                <div>
                  <small>{role}</small> <b>{name}</b>
                  {status && <span>{status}</span>}
                </div>
                <div className={styles.value}>
                  {before !== undefined && !Array.isArray(before) && <><del>{displayValue(before)}</del> →</>}
                  {Array.isArray(value) && <span title="Reference to an array">↗</span>}
                  <code key={changed ? index : "saved"}>{displayValue(value)}</code>
                  <small>{Array.isArray(value) ? `length ${value.length}` : typeof value}</small>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className={styles.empty}>
          {state.result === undefined ? "No call yet. Local variables will appear here when the function runs." : (
            <>The call is over. Its local variables are gone. <strong>Returned {String(state.result)}</strong></>
          )}
        </p>
      )}
      <div className={styles.header}>
        <h3><span className={styles.stackIcon} aria-hidden="true" />Call stack</h3>
        {frame ? <><span>Frame {state.frames.length}</span><code>{frame.title}</code></> : <span>Empty</span>}
        {frame && <small>{state.frames.length > 1 ? `${state.frames.length - 1} waiting` : "Running"}</small>}
      </div>
    </div>
  );
}

type Props = {
  timeline: PlayerStep[];
  index: number;
  lines: number;
  children: ReactNode;
  /** Extra overlay controls that stay visible even on the opening diagram. */
  actions?: ReactNode;
};

export default function ExecutionStage({ timeline, index, lines, children, actions }: Props) {
  const state = useMemo(() => deriveExecution(timeline, index), [timeline, index]);
  const speed = usePlayerStore(s => s.speed);
  const step = timeline[index];
  const links = useMemo(() => state ? transfers(state, step) : [], [state, step]);
  if (!state) return <section className="sim-stage" aria-label="3D scene and controls">{children}</section>;
  const opening = step.type === "code" && (step.effect?.kind === "define" ||
    (step.effect?.kind === "enter" && state.name === "ticketCounter"));
  return (
    <section className={`sim-stage ${styles.stage}`} aria-label="Program execution"
      data-bridge={links.some(link => link.scene)}
      style={{ "--read": links.some(link => !link.write) ? .95 : 0, "--duration": `${1 / speed}s` } as CSSProperties}>
      <div className={styles.viewport}>
        {opening ? <FunctionDiagram state={state} lines={lines} key={index} /> : children}
        {actions}
      </div>
      <Memory state={state} step={step} index={index} />
      <ValuePaths links={links} key={index} />
    </section>
  );
}
