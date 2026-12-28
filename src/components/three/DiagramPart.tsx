"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Html, Line, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { BackSide, type Group } from "three";
import { phase, trail } from "@/lib/player/journey";
import type { Diagram, Mark, Band, Edge, Tone, Point } from "@/lib/player/diagrams/model";
import { FlowLine } from "./Arrow";
import type { StepClock } from "./useStepClock";

const colors: Record<Tone, string> = {
  blue: "#435de4", mint: "#009e87", purple: "#9455de", gold: "#f59a24",
  water: "#28bdf4", muted: "#b4bedd", red: "#dc4867",
};

function touches(point: Point, edge: Edge) {
  const near = (a: Point, b: Point) => Math.abs(a.x - b.x) < 0.02 && Math.abs(a.y - b.y) < 0.02;
  return near(point, edge.from) || near(point, edge.to);
}

function Connection({ edge, clock, active }: { edge: Edge; clock: StepClock; active: Point | null }) {
  const { from, to, tone, arch = 0 } = edge;
  const points = useMemo(() => trail(t => ({
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * arch,
    z: edge.flow ? .03 : -.18,
  })), [from, to, arch, edge.flow]);
  const linked = active ? touches(active, edge) : false;
  const dimmed = active !== null && !linked;
  const width = linked ? (edge.flow ? 7 : 4.5) : edge.flow ? 5 : tone === "muted" ? 1 : 2.5;
  return (
    <>
      <Line points={points} lineWidth={width}
        color={colors[tone]} transparent
        opacity={dimmed ? 0.16 : linked ? 1 : tone === "muted" ? .46 : .9} />
      {edge.flow && !dimmed && <FlowLine points={points} color="#ffffff" clock={clock} />}
    </>
  );
}

function Range({ band, before, clock, active }: {
  band: Band; before?: Band; clock: StepClock; active: Point | null;
}) {
  const ref = useRef<Group>(null);
  const color = colors[band.tone];
  const linked = active
    ? Math.abs(active.x - band.x) <= band.width / 2 + 0.05
    : false;
  const dimmed = active !== null && !linked;
  useFrame(() => {
    if (!ref.current) return;
    const t = phase(clock.current, 0, .8);
    const w = band.width + ((before?.width ?? band.width) - band.width) * (1 - t);
    const h = band.height + ((before?.height ?? 0) - band.height) * (1 - t);
    ref.current.scale.set(w, Math.max(h, .001), 1);
    ref.current.position.x = band.x + ((before?.x ?? band.x) - band.x) * (1 - t);
    ref.current.position.y = band.y + ((before?.y ?? band.y - band.height / 2) - band.y) * (1 - t);
  }, -1);
  return (
    <group ref={ref} position={[band.x, band.y, band.fill ? 0 : .56]}>
      <mesh>
        <boxGeometry args={[1, 1, band.fill ? .72 : .04]} />
        <meshBasicMaterial color={color} transparent
          opacity={(band.fill ? .56 : .12) * (dimmed ? .35 : 1) + (linked ? .12 : 0)}
          depthWrite={false} />
      </mesh>
      <Line points={band.fill ? [[-.5, .5, .37], [.5, .5, .37]] :
        [[-.5,-.5,.03],[-.5,.5,.03],[.5,.5,.03],[.5,-.5,.03],[-.5,-.5,.03]]}
        color={color} lineWidth={linked ? 3.8 : dimmed ? 1.2 : 2.6} transparent
        opacity={dimmed ? .35 : 1} />
    </group>
  );
}

function Balloon({ color, order, count, clock }: {
  color: string; order?: number; count: number; clock: StepClock;
}) {
  const rubber = useRef<Group>(null);
  const sparks = useRef<Group>(null);
  useFrame(() => {
    const t = order === undefined ? 0 : phase(clock.current * count, order, order + 1);
    if (rubber.current) {
      rubber.current.scale.setScalar(Math.max(.001, 1 + .18 * Math.sin(t * Math.PI) - phase(t, .32, .7)));
      rubber.current.visible = t < .7;
    }
    if (sparks.current) {
      sparks.current.visible = t > .42;
      sparks.current.scale.setScalar(.4 + .7 * Math.sin(t * Math.PI));
    }
  }, -1);
  return (
    <>
      <group ref={rubber}>
        <mesh scale={[.56, .74, .56]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshStandardMaterial color={color} roughness={.21} metalness={.06} />
        </mesh>
        <mesh position={[0, -.77, 0]}>
          <coneGeometry args={[.09, .17, 10]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <Line points={[[0,-.79,0],[.08,-1.11,.01],[-.07,-1.55,.03],[0,-2.18,0]]} color="#7584b4" />
      </group>
      <group ref={sparks}>
        {Array.from({ length: 8 }, (_, i) => (
          <group key={i} rotation={[0, 0, i * Math.PI / 4]}>
            <mesh position={[0, .81, 0]}>
              <capsuleGeometry args={[.037, .23, 4, 8]} />
              <meshBasicMaterial color={color} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

type InspectPoint = { clientX: number; clientY: number };

type Props = {
  diagram: Diagram;
  previous: Diagram | null;
  clock: StepClock;
  onSelect?: (index: number) => void;
  onInspect?: (mark: Mark, point?: InspectPoint) => void;
  selectedKey?: string | null;
  onSelectedKeyChange?: (key: string | null) => void;
};

function DiagramMark({ mark, before, clock, count, active, onHover, onSelect }: {
  mark: Mark; before?: Mark; clock: StepClock; count: number;
  active: boolean;
  onHover: (key: string | null) => void;
  onSelect: (key: string, index: number | undefined, point?: InspectPoint) => void;
}) {
  const group = useRef<Group>(null);
  const visual = useRef<Group>(null);
  const { shape, index, tone, note, value, x, y } = mark;
  const color = colors[tone];
  const width = mark.width ?? 1.36;
  const height = mark.height ?? 1;
  const bar = shape === "bar";
  const raised = before && before.index !== index;
  const dotRadius = mark.radius ?? (index === undefined ? .38 : .52);
  const solid = <meshStandardMaterial color={color} roughness={.38} metalness={.09} />;
  const haloScale = (dotRadius + .085) / dotRadius;
  const ringScale: [number, number, number] = shape === "coin"
    ? [.8, .8, 1] : [.85, .85, 1];
  useFrame((_, rawDelta) => {
    const node = group.current;
    if (!node) return;
    const delta = Math.min(rawDelta, 0.05);
    if (before) {
      const t = phase(clock.current, 0, .82);
      const lift = raised ? Math.sin(t * Math.PI) * (before.x < x ? .54 : -.54) : 0;
      node.position.set(before.x + (x - before.x) * t, before.y + (y - before.y) * t + lift, lift);
    }
    if (visual.current) {
      const target = active ? 1.075 : 1;
      const k = 1 - Math.exp(-delta * 14);
      visual.current.scale.setScalar(
        visual.current.scale.x + (target - visual.current.scale.x) * k,
      );
    }
  }, -1);
  const activate = () => onHover(mark.key);
  const deactivate = () => onHover(null);
  const pick = (point?: InspectPoint) => onSelect(mark.key, index, point);
  return (
    <group ref={group} position={[x, y, 0]}
      onPointerOver={e => { e.stopPropagation(); activate(); }}
      onPointerOut={e => { e.stopPropagation(); deactivate(); }}
      onClick={e => {
        e.stopPropagation();
        pick({ clientX: e.nativeEvent.clientX, clientY: e.nativeEvent.clientY });
      }}>
      <group ref={visual}>
        {(shape === "tile" || bar) && (
          <RoundedBox args={[width, height, bar ? .7 : .18]} radius={Math.min(.08, height / 3)} smoothness={2} castShadow={bar}>
            {solid}
          </RoundedBox>
        )}
        {shape === "balloon" && <Balloon color={color} order={mark.pop} count={count} clock={clock} />}
        {shape === "dot" && (
          <mesh castShadow>
            <sphereGeometry args={[dotRadius, 32, 22]} />
            {solid}
          </mesh>
        )}
        {shape === "coin" && (
          <group rotation={[Math.PI / 2, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[.58, .58, .18, 40]} />
              <meshStandardMaterial color={color} roughness={.32} metalness={.42} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, .1, 0]}>
              <torusGeometry args={[.47, .035, 8, 32]} />
              <meshStandardMaterial color="#fff1a5" />
            </mesh>
          </group>
        )}
        {active && shape === "dot" && (
          <mesh scale={haloScale}>
            <sphereGeometry args={[dotRadius, 32, 22]} />
            <meshBasicMaterial color="#3f5bf5" transparent opacity={.95} side={BackSide} depthWrite={false} />
          </mesh>
        )}
        {active && (shape === "tile" || bar) && (
          <RoundedBox args={[width + .14, height + .14, bar ? .72 : .16]}
            radius={Math.min(.1, height / 3)} smoothness={2} position={[0, 0, -.02]}>
            <meshBasicMaterial color="#3f5bf5" />
          </RoundedBox>
        )}
        {active && shape !== "dot" && shape !== "tile" && !bar && (
          <mesh position={[0, 0, .05]} scale={ringScale}>
            <ringGeometry args={[.78, .92, 40]} />
            <meshBasicMaterial color="#3f5bf5" transparent opacity={.55} depthWrite={false} />
          </mesh>
        )}
      </group>
      <Html center position={[0, bar ? -height / 2 + .05 : 0, .63]} zIndexRange={[7, 5]} style={{ pointerEvents: "none" }}>
        {index === undefined ? (
          <span className={`diagram-extra${active ? " is-active" : ""}`} data-shape={shape} data-tone={tone}>{value}{note}</span>
        ) : (
          <button type="button" className={`diagram-mark${active ? " is-active" : ""}`} data-scene={`cell-${index}`} data-tone={tone}
            aria-label={`Index ${index}, value ${value}${note ? ", " + note : ""}`}
            aria-pressed={active}
            onMouseEnter={activate} onMouseLeave={deactivate}
            onFocus={activate} onBlur={deactivate}
            onClick={e => {
              e.stopPropagation();
              pick({ clientX: e.clientX, clientY: e.clientY });
            }}>
            {note && <em>{mark.pop !== undefined ? "Pop " : ""}{note}</em>}
            <b>{value}</b><small>#{index}</small>
          </button>
        )}
      </Html>
    </group>
  );
}

export default function DiagramPart({
  diagram,
  previous,
  clock,
  onSelect,
  onInspect,
  selectedKey: controlledSelected,
  onSelectedKeyChange,
}: Props) {
  const { inputs, extras, edges, bands } = diagram;
  const [hover, setHover] = useState<{ diagram: Diagram; key: string } | null>(null);
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const selectedKey = controlledSelected !== undefined ? controlledSelected : internalSelected;
  const allMarks = [...inputs, ...extras];
  const hoveredKey = hover?.diagram === diagram ? hover.key : null;
  const activeKey = hoveredKey ?? selectedKey;
  const activeMark = activeKey ? allMarks.find(mark => mark.key === activeKey) ?? null : null;

  // Moving to another step clears the cursor; a stale hover entry is ignored
  // above until the pointer enters a mark of the new diagram.
  useEffect(() => {
    document.body.style.cursor = "";
  }, [diagram]);

  useEffect(() => () => { document.body.style.cursor = ""; }, []);

  function handleHover(key: string | null) {
    setHover(key ? { diagram, key } : null);
    document.body.style.cursor = key ? "pointer" : "";
  }

  function handleSelect(key: string, index: number | undefined, point?: InspectPoint) {
    const next = selectedKey === key ? null : key;
    if (controlledSelected === undefined) setInternalSelected(next);
    onSelectedKeyChange?.(next);
    if (index !== undefined) onSelect?.(index);
    const mark = next ? allMarks.find(item => item.key === key) : undefined;
    if (next && mark) onInspect?.(mark, point);
  }

  return (
    <group>
      {edges.map((edge, i) => <Connection key={i} edge={edge} clock={clock} active={activeMark} />)}
      {bands.map(band => <Range key={band.key} band={band} clock={clock}
        before={previous?.bands.find(b => band.key === b.key)} active={activeMark} />)}
      {allMarks.map(mark => {
        const i = mark.index;
        let before = i === undefined ? previous?.extras.find(item => item.key === mark.key) : previous?.inputs[i];
        if (i !== undefined && before && before.value !== mark.value) {
          before = previous?.inputs.find((p, j) => p.value === mark.value && inputs[j]?.value === before?.value) ?? before;
        }
        return <DiagramMark key={mark.key} mark={mark} before={before} count={inputs.length}
          active={activeMark?.key === mark.key}
          clock={clock} onHover={handleHover} onSelect={handleSelect} />;
      })}
    </group>
  );
}
