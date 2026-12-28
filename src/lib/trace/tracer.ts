import type { LineNote, Primitive, Snapshot, TraceEvent } from "../lesson/schema";

export const DEFAULT_MAX_EVENTS = 500;

/** Thrown when running code produces too many trace steps (loop / runaway). */
export class TraceLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TraceLimitError";
  }
}

function plain(value: Primitive): string {
  if (value === null) return "null";
  if (typeof value === "string") return value;
  return String(value);
}

function plainArgs(args: Primitive[]): string {
  return args.map(plain).join(", ");
}

/**
 * Records a real execution as lesson trace events (Step A4).
 *
 * Instrumented functions call `call`, `ret`, `compare`, `enqueue`, `dequeue`,
 * `update` and `move` as they execute. The recorder keeps the active call stack
 * so `parent` and return order always match the real stack.
 */
export class Recorder {
  readonly events: TraceEvent[] = [];
  private pending: LineNote[] = [];
  private nextId = 1;
  private stack: { id: number; name: string; args: Primitive[] }[] = [];
  private readonly maxEvents: number;

  constructor(maxEvents: number = DEFAULT_MAX_EVENTS) {
    this.maxEvents = maxEvents;
  }

  /** Record control flow without inventing a change to the scene. */
  visit(line: number, description: string, effect?: LineNote["effect"]): void {
    this.pending.push({ line, description, ...(effect ? { effect } : {}) });
  }

  private push(event: TraceEvent): void {
    if (this.events.length >= this.maxEvents) {
      throw new TraceLimitError(
        `The trace reached ${this.maxEvents} steps. Use a smaller input.`,
      );
    }
    if (this.pending.length) {
      event.before = this.pending;
      this.pending = [];
    }
    this.events.push(event);
  }

  private withLine(line: number | undefined): { line?: number } {
    return line !== undefined ? { line } : {};
  }

  /** A function call starts. Returns the stable call id used by `ret`. */
  call(name: string, args: Primitive[], line?: number, description?: string): number {
    const id = this.nextId++;
    const parent = this.stack.length > 0 ? this.stack[this.stack.length - 1].id : null;
    this.stack.push({ id, name, args });
    this.push({
      type: "call",
      id,
      parent,
      name,
      args,
      description: description ?? `${name}(${plainArgs(args)}) starts.`,
      ...this.withLine(line),
    });
    return id;
  }

  /** The active call finishes and returns `value`. */
  ret(id: number, value: Primitive, line?: number, description?: string): void {
    const active = this.stack.pop();
    if (!active || active.id !== id) {
      throw new Error(`Recorder: return for call ${id} does not match the active call`);
    }
    this.push({
      type: "return",
      id,
      value,
      description: description ?? `${active.name}(${plainArgs(active.args)}) returns ${plain(value)}.`,
      ...this.withLine(line),
    });
  }

  compare(
    indices: number[],
    values: Primitive[],
    line?: number,
    options: {
      target?: Primitive;
      outcome?: "less" | "equal" | "greater";
      description?: string;
    } = {},
  ): void {
    const shown = values.map(plain).join(", ");
    const target = options.target !== undefined ? ` with ${plain(options.target)}` : "";
    const result = options.outcome !== undefined ? ` → ${options.outcome}` : "";
    this.push({
      type: "compare",
      indices,
      values,
      ...(options.target !== undefined ? { target: options.target } : {}),
      ...(options.outcome !== undefined ? { outcome: options.outcome } : {}),
      description: options.description ?? `Compare ${shown} at index ${indices.join(", ")}${target}${result}.`,
      ...this.withLine(line),
    });
  }

  move(
    from: string,
    to: string,
    line?: number,
    options: { value?: Primitive; index?: number; description?: string } = {},
  ): void {
    this.push({
      type: "move",
      from,
      to,
      ...(options.value !== undefined ? { value: options.value } : {}),
      ...(options.index !== undefined ? { index: options.index } : {}),
      description:
        options.description ??
        `Move ${options.value !== undefined ? plain(options.value) : "item"} from ${from} to ${to}.`,
      ...this.withLine(line),
    });
  }

  enqueue(value: Primitive, line?: number, options: { label?: string; description?: string } = {}): void {
    this.push({
      type: "enqueue",
      value,
      ...(options.label !== undefined ? { label: options.label } : {}),
      description: options.description ?? `${options.label ?? plain(value)} joins the back of the queue.`,
      ...this.withLine(line),
    });
  }

  dequeue(value: Primitive, line?: number, options: { label?: string; description?: string } = {}): void {
    this.push({
      type: "dequeue",
      value,
      ...(options.label !== undefined ? { label: options.label } : {}),
      description: options.description ?? `${options.label ?? plain(value)} leaves the front of the queue.`,
      ...this.withLine(line),
    });
  }

  update(name: string, value: Primitive, line?: number, description?: string, snapshot?: Snapshot): void {
    this.push({
      type: "update",
      ...(snapshot ? { snapshot } : {}),
      name,
      value,
      description: description ?? `${name} is now ${plain(value)}.`,
      ...this.withLine(line),
    });
  }
}
