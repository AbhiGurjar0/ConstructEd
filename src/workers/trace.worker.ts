import type { TraceEvent } from "../lib/lesson/schema";
import type { InputValue } from "../lib/lesson/schema";
import { runTrace } from "../lib/trace/runners";

type TraceWorkerRequest = {
  id: number;
  topic: string;
  input: InputValue;
};

type TraceWorkerResponse =
  | { id: number; ok: true; trace: TraceEvent[] }
  | { id: number; ok: false; error: string };

type WorkerScope = {
  onmessage: ((event: MessageEvent<TraceWorkerRequest>) => void) | null;
  postMessage: (message: TraceWorkerResponse) => void;
};

/** Runs instrumented lesson code off the main thread so a slow loop cannot freeze the page. */
const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
  const { id, topic, input } = event.data;
  try {
    const trace = runTrace(topic, input);
    scope.postMessage({ id, ok: true, trace });
  } catch (error) {
    scope.postMessage({
      id,
      ok: false,
      error: error instanceof Error ? error.message : "Could not run the simulation.",
    });
  }
};
