"use client";

import type { CallNode } from "@/lib/player/derive";
import { formatArgs, formatValue } from "@/lib/player/format";

type Props = {
  call: CallNode | null;
  startStep: number;
  parent: CallNode | null;
  onClose: () => void;
};

function callTitle(call: CallNode): string {
  return call.name ? `${call.name}(${formatArgs(call.args)})` : `Call #${call.id}`;
}

/** Details for a call block the learner clicked in the 3D scene. */
export default function CallInspector({ call, parent, startStep, onClose }: Props) {
  if (!call) return null;

  const status = call.isBase ? `base case (${call.status})` : call.status;
  const returnText =
    call.returnValue !== undefined
      ? formatValue(call.returnValue)
      : call.status === "done"
        ? "done"
        : "not returned yet";

  return (
    <section className="panel-card inspector" aria-label="Selected call">
      <div className="inspector-head">
        <h2>Selected call</h2>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={onClose}
          aria-label="Close call details"
        >
          Close
        </button>
      </div>
      <p className="inspector-title">{callTitle(call)}</p>
      <dl className="inspector-grid">
        <dt>Status</dt>
        <dd>{status}</dd>
        <dt>Call id</dt>
        <dd>#{call.id}</dd>
        <dt>Arguments</dt>
        <dd>{call.args.length > 0 ? formatArgs(call.args) : "none"}</dd>
        <dt>Parent</dt>
        <dd>{parent ? callTitle(parent) : "none (top-level call)"}</dd>
        <dt>Starts at step</dt>
        <dd>{startStep}</dd>
        <dt>Return value</dt>
        <dd>{returnText}</dd>
      </dl>
    </section>
  );
}
