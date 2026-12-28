"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line, RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import { FlowLine } from "./Arrow";
import { phase, queueSlot, rowPosition, trail } from "@/lib/player/journey";
import type { StepClock } from "./useStepClock";

type QueueItem = { id: string | number; label: string };

type Props = {
  items: QueueItem[];
  gate: number;
  clock: StepClock;
  enteringId: string | number | null;
  leavingId: string | number | null;
  onSelect?: (id: string | number) => void;
};

function QueueBlock({ item, from, to, state, clock, onSelect }: {
  item: QueueItem;
  from: number;
  to: number;
  state: "waiting" | "joining" | "leaving";
  clock: StepClock;
  onSelect: Props["onSelect"];
}) {
  const group = useRef<Group>(null);
  const limbs = useRef<(Group | null)[]>([]);
  const color = state === "joining" ? "#f59e0b" : state === "leaving" ? "#14b8a6" : "#465be0";
  const height = Math.abs(to - from) * .06;
  const path = useMemo(() => state === "waiting" ? null : trail(t => rowPosition(from, to, height, t)),
    [from, to, height, state]);
  useFrame(() => {
    if (!group.current) return;
    const t = phase(clock.current, 0, 0.9);
    const { x, y } = rowPosition(from, to, height, t);
    const stride = Math.sin(t * Math.PI * 6) * Math.min(1, Math.abs(to - from));
    group.current.position.set(x, y + Math.abs(stride) * .05, 0);
    limbs.current.forEach((limb, i) => {
      if (limb) limb.rotation.x = (i % 2 ? 1 : -1) * (i < 2 ? .54 : -.46) * stride;
    });
  }, -1);

  return (
    <>
      {path && <FlowLine points={path} clock={clock} color={state === "joining" ? "#5165cb" : "#078574"} />}
      <group ref={group} position={[from, 0, 0]} onClick={event => {
        event.stopPropagation();
        onSelect?.(item.id);
      }}>
        <group rotation={[0, -.88, 0]}>
          <mesh position={[0, .24, 0]} castShadow>
            <capsuleGeometry args={[.285, .36, 10, 24]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, .92, 0]} castShadow>
            <sphereGeometry args={[.32, 24, 20]} />
            <meshStandardMaterial color="#e9a572" />
          </mesh>
          <mesh position={[0, .98, -.03]} rotation={[-.24,0,0]}>
            <sphereGeometry args={[.333, 24, 12, 0, Math.PI * 2, 0, 1.29]} />
            <meshStandardMaterial color="#322335" />
          </mesh>
          {[-1, 1].map((side, i) => (
            <group key={side}>
              <mesh position={[side * .115, .93, .291]}>
                <sphereGeometry args={[.032, 10, 8]} />
                <meshBasicMaterial color="#312443" />
              </mesh>
              <group ref={node => { limbs.current[i] = node; }} position={[side * .141, -.08, 0]}>
                <mesh position={[0, -.26, 0]} castShadow>
                  <capsuleGeometry args={[.102, .37, 6, 12]} />
                  <meshStandardMaterial color="#24366c" />
                </mesh>
                <RoundedBox args={[.23,.14,.35]} radius={.062} position={[0, -.52,.05]}>
                  <meshStandardMaterial color="#202341" />
                </RoundedBox>
              </group>
              <group ref={node => { limbs.current[i + 2] = node; }} position={[side * .31, .47, 0]}>
                <mesh position={[0, -.23, 0]}>
                  <capsuleGeometry args={[.092, .36, 6, 12]} />
                  <meshStandardMaterial color={color} />
                </mesh>
                <mesh position={[0,-.47,0]}>
                  <sphereGeometry args={[.095, 12, 12]} />
                  <meshStandardMaterial color="#e9a572" />
                </mesh>
              </group>
            </group>
          ))}
        </group>
        <Html center position={[0, 1.66, .25]} style={{ pointerEvents: "none" }}>
          <div data-scene={state === "waiting" ? undefined : "queue-item"} className={`call-label queue-${state}`}>
            <span className="call-label-title">{item.label}</span>
            <span className="call-label-status">{state}</span>
          </div>
        </Html>
      </group>
    </>
  );
}

/** Stable entry and service points. Remaining people move forward as the front leaves. */
export default function QueuePart({ items, gate, clock, enteringId, leavingId, onSelect }: Props) {
  const leaving = items.findIndex(item => item.id === leavingId);
  const before = items.length - Number(enteringId !== null);
  const after = items.length - Number(leaving !== -1);
  return (
    <group>
      <Line points={[[-gate, -0.75, 0], [gate, -0.75, 0]]} color="#9daade" lineWidth={2} />
      {[-gate, gate].map(x => (
        <group key={x} position={[x, 0, 0]}>
          <RoundedBox args={[1.65, 0.13, 0.8]} radius={0.05} position={[0, -0.75, 0]}>
            <meshStandardMaterial color="#424e79" />
          </RoundedBox>
          {x < 0 && (
            <group position={[0,0,-.57]}>
              <RoundedBox args={[1.76,2.48,.26]} position={[0,.54,0]} radius={.09}>
                <meshStandardMaterial color="#5366ce" />
              </RoundedBox>
              <RoundedBox args={[1.49,1.36,.12]} position={[0,.84,.14]} radius={.07}>
                <meshStandardMaterial color="#bfedfb" />
              </RoundedBox>
              <RoundedBox args={[1.85,.16,.53]} position={[0,.09,.2]} radius={.04}>
                <meshStandardMaterial color="#223364" />
              </RoundedBox>
              <RoundedBox args={[1.95,.28,.5]} position={[0,1.77,.12]} radius={.07}>
                <meshStandardMaterial color="#293dae" />
              </RoundedBox>
            </group>
          )}
          <Html center position={[0, 2.42, 0]} style={{ pointerEvents: "none" }}>
            <div className="stack-title">{x < 0 ? "Counter" : "Entry"}</div>
          </Html>
        </group>
      ))}
      <Html center position={[0, 2.42, 0]} style={{ pointerEvents: "none" }}>
        <div className="stack-title">{items.length ? "Front ← Back" : "Queue is empty"}</div>
      </Html>
      {items.map((item, index) => {
        const joining = item.id === enteringId;
        const exiting = index === leaving;
        const nextIndex = leaving !== -1 && index > leaving ? index - 1 : index;
        return (
          <QueueBlock key={item.id} item={item} clock={clock}
            state={joining ? "joining" : exiting ? "leaving" : "waiting"}
            from={joining ? gate : queueSlot(index, before)}
            to={exiting ? -gate : queueSlot(nextIndex, after)}
            onSelect={onSelect} />
        );
      })}
    </group>
  );
}
