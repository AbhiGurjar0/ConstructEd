"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { StepClock } from "./useStepClock";
import { FlowLine } from "./Arrow";
import { CELL_GAP, phase, rowPosition, trail } from "@/lib/player/journey";
import { Html, RoundedBox } from "@react-three/drei";
import type { ArrayCellState, ArrayPointer } from "@/lib/player/deriveArray";

type Props = {
  clock: StepClock;
  previous: ArrayPointer[];
  values: Array<number | string>;
  previousValues?: Array<number | string>;
  indexed?: boolean;
  /** Per-cell visual state; cells not listed use "normal". */
  states?: Record<number, ArrayCellState>;
  /** Named pointers such as lo / mid / hi drawn above the cells. */
  pointers?: ArrayPointer[];
  onSelect?: (index: number) => void;
};

const CELL_COLORS: Record<ArrayCellState, string> = {
  normal: "#475569",
  "in-range": "#2563eb",
  active: "#f59e0b",
  found: "#14b8a6",
  ignored: "#334155",
};

const STATE_LABELS: Record<ArrayCellState, string> = {
  normal: "",
  "in-range": "",
  active: "check",
  found: "found",
  ignored: "out",
};

const CELL_WIDTH = 0.95;
// Pointers travel from their old positions. New and retired pointers use
// the array heading as their source and destination.
function MovingPointer({ name, clock, previous, pointers, offset }: {
  name: string;
  clock: StepClock;
  previous: ArrayPointer[];
  pointers: ArrayPointer[];
  offset: number;
}) {
  const group = useRef<Group>(null);
  const label = useRef<HTMLDivElement>(null);
  function point(list: ArrayPointer[]) {
    const index = list.find(p => p.label === name)?.index;
    if (index === undefined) return { x: 0, y: 2.05, opacity: 0 };
    const row = list.filter(p => p.index === index).findIndex(p => p.label === name);
    return { x: index * CELL_GAP - offset, y: 0.81 + row * 0.68, opacity: 1 };
  }
  const start = point(previous);
  const end = point(pointers);
  useFrame(() => {
    const node = group.current;
    if (!node) return;
    const t = phase(clock.current, 0, 0.78);
    node.position.set(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t, 0);
    const alpha = start.opacity + (end.opacity - start.opacity) * t;
    if (label.current) label.current.style.opacity = String(alpha);
    node.visible = alpha > 0;
  }, -1);
  return (
    <group ref={group}>
      <mesh position={[0, -0.16, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.08, 0.2, 10]} />
        <meshBasicMaterial color="#6752ca" />
      </mesh>
      <Html center position={[0, 0.18, 0]} style={{ pointerEvents: "none" }}>
        <div ref={label} className="array-pointer">{name}</div>
      </Html>
    </group>
  );
}

/** Preserve paths for swaps and writes, including arrays with equal values. */
function CellMotion({ clock, x, from, children }: {
  clock: StepClock; x: number; from: number; children: React.ReactNode;
}) {
  const group = useRef<Group>(null);
  const height = from < x ? .92 : -.92;
  const path = useMemo(() => from === x ? null : trail(t => rowPosition(from, x, height, t)), [from, x, height]);
  useFrame(() => {
    if (!group.current) return;
    const t = phase(clock.current, 0, .85);
    const position = rowPosition(from, x, path ? height : 0, t);
    group.current.position.set(position.x, position.y, 0);
  }, -1);
  return (
    <>
      {path && <FlowLine points={path} clock={clock} />}
      <group ref={group} position={[x, 0, 0]}>{children}</group>
    </>
  );
}

/** Horizontal array of cells with optional range highlight and pointers (binary search). */
export default function ArrayPart({ clock, previous, previousValues, indexed, values, states = {}, pointers = [], onSelect }: Props) {
  const step = CELL_GAP;
  const offset = ((values.length - 1) * step) / 2;

  return (
    <group>
      <Html center position={[0, 2.35, 0]} style={{ pointerEvents: "none" }}>
        <div className="stack-title">
          Array <span>{values.length} cells</span>
        </div>
      </Html>

      {values.map((value, index) => {
        const state = states[index] ?? "normal";
        const x = index * step - offset;
        const status = indexed ? "#" + index : STATE_LABELS[state];
        const origin = indexed && previousValues && previousValues[index] !== value
          ? previousValues.findIndex((v, j) => v === value && values[j] !== v) : -1;
        return (
          <CellMotion key={index} clock={clock} x={x} from={origin < 0 ? x : origin * step - offset}>
            <RoundedBox
              args={[CELL_WIDTH, 0.85, 0.45]}
              radius={0.1}
              smoothness={4}
              castShadow
              onClick={
                onSelect
                  ? (event) => {
                      event.stopPropagation();
                      onSelect(index);
                    }
                  : undefined
              }
            >
              <meshStandardMaterial
                color={CELL_COLORS[state]}
                emissive={CELL_COLORS[state]}
                emissiveIntensity={state === "active" || state === "found" ? 0.5 : 0.05}
                roughness={0.45}
                metalness={0.2}
                transparent={state === "ignored"}
                opacity={state === "ignored" ? 0.4 : 1}
              />
            </RoundedBox>
            <Html center position={[0, 0, 0.28]} style={{ pointerEvents: "none" }}>
              <div data-scene={`cell-${index}`} className={`array-cell-label state-${state}`}>
                <span className="array-cell-value">{String(value)}</span>
                {status ? <span className="array-cell-status">{status}</span> : null}
              </div>
            </Html>
          </CellMotion>
        );
      })}

      {Array.from(new Set([...previous, ...pointers].map(p => p.label))).map(name => (
        <MovingPointer key={name} name={name} clock={clock} previous={previous} pointers={pointers} offset={offset} />
      ))}
    </group>
  );
}
