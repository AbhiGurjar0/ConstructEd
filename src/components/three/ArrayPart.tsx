"use client";

import { Html, RoundedBox } from "@react-three/drei";
import type { ArrayCellState, ArrayPointer } from "@/lib/player/deriveArray";

type Props = {
  values: Array<number | string>;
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
  active: "checking",
  found: "found",
  ignored: "ignored",
};

const CELL_WIDTH = 0.95;
const CELL_GAP = 0.18;

/** Horizontal array of cells with optional range highlight and pointers (binary search). */
export default function ArrayPart({ values, states = {}, pointers = [], onSelect }: Props) {
  const step = CELL_WIDTH + CELL_GAP;
  const offset = ((values.length - 1) * step) / 2;

  return (
    <group>
      <Html center position={[0, 1.15, 0]} style={{ pointerEvents: "none" }}>
        <div className="stack-title">
          Array <span>{values.length} cells</span>
        </div>
      </Html>

      {values.map((value, index) => {
        const state = states[index] ?? "normal";
        const x = index * step - offset;
        const status = STATE_LABELS[state];
        return (
          <group key={index} position={[x, 0, 0]}>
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
              <div className={`array-cell-label state-${state}`}>
                <span className="array-cell-value">{String(value)}</span>
                {status ? <span className="array-cell-status">{status}</span> : null}
              </div>
            </Html>
          </group>
        );
      })}

      {pointers.map((pointer) => {
        if (pointer.index < 0 || pointer.index >= values.length) return null;
        const x = pointer.index * step - offset;
        return (
          <group key={pointer.label} position={[x, 0.78, 0]}>
            <mesh position={[0, -0.16, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.08, 0.2, 10]} />
              <meshBasicMaterial color="#c4b5fd" />
            </mesh>
            <Html center position={[0, 0.22, 0]} style={{ pointerEvents: "none" }}>
              <div className="array-pointer">{pointer.label}</div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
