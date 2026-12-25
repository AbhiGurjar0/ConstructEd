"use client";

import { useCallback, useState } from "react";
import type { InputValue, TraceEvent } from "@/lib/lesson/schema";

type WorkerResponse =
  | { id: number; ok: true; trace: TraceEvent[] }
  | { id: number; ok: false; error: string };

export type TraceRunError = { topic: string; message: string };

/** Hard stop for any browser code run: the worker is terminated after this time. */
export const TRACE_TIMEOUT_MS = 2000;

/**
 * Runs a verified lesson's instrumented code in a Web Worker (Step A4).
 * A new worker is created per run and always terminated on finish, error or timeout.
 */
export function useTraceRunner() {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<TraceRunError | null>(null);

  const run = useCallback((topic: string, input: InputValue): Promise<TraceEvent[]> => {
    return new Promise((resolve, reject) => {
      setRunning(true);
      setError(null);

      let settled = false;
      let worker: Worker | null = null;
      const timers: { timeoutId: number | undefined } = { timeoutId: undefined };

      const finish = (callback: () => void) => {
        if (settled) return;
        settled = true;
        if (timers.timeoutId !== undefined) window.clearTimeout(timers.timeoutId);
        worker?.terminate();
        setRunning(false);
        callback();
      };

      try {
        worker = new Worker(new URL("../../workers/trace.worker.ts", import.meta.url), {
          type: "module",
        });
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : "Could not start the simulation runner.";
        setRunning(false);
        setError({ topic, message });
        reject(new Error(message));
        return;
      }

      timers.timeoutId = window.setTimeout(() => {
        const message = "The code took too long to run and was stopped.";
        finish(() => {
          setError({ topic, message });
          reject(new Error(message));
        });
      }, TRACE_TIMEOUT_MS);

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const data = event.data;
        if (data.ok) {
          finish(() => resolve(data.trace));
        } else {
          finish(() => {
            setError({ topic, message: data.error });
            reject(new Error(data.error));
          });
        }
      };

      worker.onerror = () => {
        const message = "The simulation runner crashed. Try again.";
        finish(() => {
          setError({ topic, message });
          reject(new Error(message));
        });
      };

      worker.postMessage({ id: 1, topic, input });
    });
  }, []);

  return { run, running, error };
}
