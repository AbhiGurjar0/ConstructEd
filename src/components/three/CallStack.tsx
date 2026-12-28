"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import type { CallNode as CallNodeData, SceneState } from "@/lib/player/derive";
import { phase, stackPosition, trail, type CallLayout } from "@/lib/player/journey";
import { callColor } from "@/lib/player/colors";
import { formatArgs } from "@/lib/player/format";
import { usePlayerStore } from "@/store/player";
import Arrow, { FlowLine } from "./Arrow";
import { callStatusLine } from "./CallNode";
import type { StepClock } from "./useStepClock";

type StackProps = {
  state: SceneState;
  layout: CallLayout;
  clock: StepClock;
  generic?: boolean;
  onPick?: (id: number) => void;
};

function StackBlock({ call, index, state, layout, clock, generic, onPick }: StackProps & {
  call: CallNodeData;
  index: number;
}) {
  const group = useRef<Group>(null);
  const label = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const selected = usePlayerStore(s => s.selectedCallId === call.id);
  const selectCall = usePlayerStore(s => s.selectCall);
  const popping = call.returnStep === state.stepIndex;
  const pushing = call.callStep === state.stepIndex;
  const slotY = layout.bottom + index * layout.spacing;
  const originX = layout.showTree ? call.x : layout.stackX;
  const originY = layout.showTree ? call.y : layout.dockY;
  const slot = useMemo(() => ({ x: layout.stackX, y: slotY }), [layout.stackX, slotY]);
  const origin = useMemo(() => ({ x: originX, y: originY }), [originX, originY]);
  const color = callColor(call.status, !generic && call.isBase);
  const title = call.name
    ? generic && !call.args.length ? call.name : `${call.name}(${formatArgs(call.args)})`
    : `${generic ? "Step" : "call"} ${call.id}`;
  const settled = callStatusLine(call, generic);
  const route = useMemo(() => {
    if ((!popping && !pushing) || !layout.showTree) return null;
    const points = trail(t => stackPosition(origin, slot, t));
    return popping ? points.reverse() : points;
  }, [popping, pushing, layout.showTree, origin, slot]);

  useFrame(() => {
    const node = group.current;
    if (!node) return;
    const start = layout.showTree ? 0.33 : 0;
    const t = popping ? Math.max(0, 1 - clock.current / 0.54)
      : pushing ? Math.max(0, (clock.current - start) / (1 - start)) : 1;
    const { x, y, z } = stackPosition(origin, slot, t);
    node.position.set(x, y, z);
    node.visible = t > 0;
    node.scale.setScalar(0.6 + 0.4 * t);
    if (label.current) label.current.style.opacity = String(phase(t, 0.02, 0.22));
    if (status.current) {
      const text = popping ? "Popping" : t < 1 ? "Pushing" : settled;
      if (status.current.textContent !== text) status.current.textContent = text;
    }
  }, -1);

  return (
    <>
      {route && (
        <group>
          <FlowLine points={route} clock={clock} color={popping ? "#078574" : "#5165cb"} />
          <Arrow from={route[13]} to={route[16]} color={popping ? "#078574" : "#4558b7"} />
        </group>
      )}
      <group ref={group}>
        <RoundedBox
          args={[layout.blockWidth, layout.spacing - 0.19, 0.5]}
          radius={0.1}
          smoothness={4}
          castShadow
          onClick={popping ? undefined : (event) => {
            event.stopPropagation();
            selectCall(selected ? null : call.id);
            onPick?.(call.id);
          }}
        >
          <meshStandardMaterial color={color} emissive={color}
            emissiveIntensity={call.status === "active" ? 0.45 : 0.05}
            roughness={0.45} metalness={0.2}
            transparent={call.status === "waiting"} opacity={call.status === "waiting" ? 0.5 : 1} />
        </RoundedBox>
        <Html center position={[0, 0, 0.3]} zIndexRange={[8, 6]} style={{ pointerEvents: "none" }}>
          <div ref={label} data-scene={call.id === state.activeId ? "frame" : "saved-frame"}
            className={`call-label ${call.status}${call.isBase && !generic ? " base" : ""}${selected ? " selected" : ""}`}>
            <span className="call-label-title">{title}</span>
            <span className="call-label-status" ref={status}>{settled}</span>
          </div>
        </Html>
      </group>
    </>
  );
}

export default function CallStack(props: StackProps) {
  const { state, layout, generic } = props;
  const byId = new Map(state.calls.map(call => [call.id, call]));
  // The trace has already popped this frame. Keep it for its trip back only.
  const ids = state.token ? [...state.activeStack, state.token.callId] : state.activeStack;
  const baseY = layout.bottom - layout.spacing / 2;
  return (
    <group>
      <RoundedBox args={[layout.blockWidth + 0.25, 0.14, 0.7]} radius={0.05} position={[layout.stackX, baseY, 0]}>
        <meshStandardMaterial color="#424e79" roughness={0.85} />
      </RoundedBox>
      <Html center position={[layout.stackX, layout.dockY, 0]} style={{ pointerEvents: "none" }}>
        <div className="stack-title">{generic ? "Stack" : "Call stack"}</div>
      </Html>
      {ids.map((id, index) => {
        const call = byId.get(id);
        return call ? <StackBlock key={id} {...props} call={call} index={index} /> : null;
      })}
    </group>
  );
}
