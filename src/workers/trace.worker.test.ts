import { beforeAll, describe, expect, it } from "vitest";

type Request = { id: number; topic: string; input: number | string | number[] };
type Response = {
  id: number;
  ok: boolean;
  trace?: { type: string }[];
  error?: string;
};
type WorkerScope = {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (message: Response) => void;
};

describe("trace worker", () => {
  let scope: WorkerScope;
  let received: Response[] = [];

  beforeAll(async () => {
    received = [];
    scope = {
      onmessage: null,
      postMessage: (message) => {
        received.push(message);
      },
    };
    // The worker file registers `self.onmessage` at import time.
    (globalThis as unknown as { self: WorkerScope }).self = scope;
    await import("./trace.worker");
  });

  function send(request: Request): Response {
    received = [];
    scope.onmessage?.({ data: request } as MessageEvent<Request>);
    expect(received).toHaveLength(1);
    return received[0];
  }

  it("runs verified code and returns the trace", () => {
    const response = send({ id: 1, topic: "factorial", input: 4 });
    expect(response.id).toBe(1);
    expect(response.ok).toBe(true);
    expect(response.trace).toHaveLength(8);
    expect(response.trace?.[0]).toMatchObject({ type: "call" });
    expect(response.trace?.[7]).toMatchObject({ type: "return" });
  });

  it("runs binary search and queue lessons too", () => {
    expect(send({ id: 2, topic: "binary-search", input: 23 }).ok).toBe(true);
    const queue = send({ id: 3, topic: "queue-ticket-counter", input: "XY" });
    expect(queue.ok).toBe(true);
    expect(queue.trace?.filter((event) => event.type === "dequeue")).toHaveLength(2);
  });

  it("returns a clean error for bad input and unknown topics", () => {
    const badInput = send({ id: 4, topic: "factorial", input: 99 });
    expect(badInput.ok).toBe(false);
    expect(badInput.error).toMatch(/whole number from 1 to 10/);

    const unknown = send({ id: 5, topic: "nope", input: 1 });
    expect(unknown.ok).toBe(false);
    expect(unknown.error).toMatch(/No code runner/);
  });
});
