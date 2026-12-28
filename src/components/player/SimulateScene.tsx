"use client";

import { useLayoutEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { Lesson } from "@/lib/lesson/schema";
import { deriveSceneState } from "@/lib/player/derive";
import { deriveArrayState } from "@/lib/player/deriveArray";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import type { ScenePick } from "@/lib/practice/types";
import { usePlayerStore } from "@/store/player";
import DiagramPart from "../three/DiagramPart";
import type { Diagram, Mark } from "@/lib/player/diagrams/model";
import { diagramAt } from "@/lib/player/diagrams";
import ArrayPart from "../three/ArrayPart";
import CallTree from "../three/CallTree";
import CallStack from "../three/CallStack";
import QueuePart from "../three/QueuePart";
import { arrayBounds, callLayout, fitView, EVENT_SECONDS, FOV, queueLayout, type Bounds } from "@/lib/player/journey";
import { useStepClock } from "../three/useStepClock";
import ReturnToken from "../three/ReturnToken";

export type SceneFocus = "tree" | "stack" | null;

type SceneMode = "recursion" | "array" | "queue" | "generic";
type Vec3 = [number, number, number];
function sceneMode(lesson: Lesson): SceneMode {
  if (lesson.components.includes("callTree") || lesson.components.includes("callStack")) {
    return "recursion";
  }
  if (lesson.components.includes("queue")) return "queue";
  if (lesson.components.includes("array")) return "array";
  return "generic";
}

function CameraRig({
  home,
  followTarget,
  allowFollow,
}: {
  home: Bounds;
  followTarget: Vec3 | null;
  allowFollow: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const controls = useThree((state) => state.controls) as unknown as {
    target: THREE.Vector3;
    update: () => void;
  } | null;
  const followSetting = usePlayerStore((s) => s.follow);
  const follow = allowFollow && followSetting;
  const resetCount = usePlayerStore((s) => s.cameraResetCount);
  const fit = useMemo(() => fitView(home, size.width, size.height), [home, size.width, size.height]);
  const delta = useMemo(() => new THREE.Vector3(), []);

  useLayoutEffect(() => {
    if (!controls) return;
    controls.target.set(fit.x, fit.y, 0);
    camera.position.set(fit.x, fit.y + 0.85, fit.distance);
    camera.lookAt(controls.target);
    controls.update();
  }, [camera, controls, resetCount, fit]);

  useFrame((_, dt) => {
    if (!controls || !followTarget || (allowFollow && !follow)) return;
    const { x, y, panX, panY } = fit;
    delta.set(
      THREE.MathUtils.clamp(followTarget[0], x - panX, x + panX),
      THREE.MathUtils.clamp(followTarget[1], y - panY, y + panY),
      0,
    ).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 4));
    // Move the camera and its target together, preserving the fitted distance.
    camera.position.add(delta);
    controls.target.add(delta);
    controls.update();
  }, -1);

  return null;
}

type ContentProps = {
  lesson: Lesson;
  diagram: Diagram | null;
  stepOverride?: number;
  focus: SceneFocus;
  onPick?: (pick: ScenePick) => void;
  onInspect?: (mark: Mark, point?: { clientX: number; clientY: number }) => void;
  selectedKey?: string | null;
  onSelectedKeyChange?: (key: string | null) => void;
};

function SimulationContent({
  lesson,
  diagram,
  stepOverride,
  focus,
  onPick,
  onInspect,
  selectedKey,
  onSelectedKeyChange,
}: ContentProps) {
  // Drei attaches its HTML labels to the canvas event target. Wait until
  // the target is connected so the first label stays mounted on startup.
  const connected = useThree((state) => Boolean(state.events.connected));
  const step = usePlayerStore((s) => s.topic === lesson.topic ? s.timeline[s.stepIndex] : undefined);
  const stepIndex = stepOverride ?? step?.traceIndex ?? 0;
  const guided = stepOverride === undefined && !!lesson.lineExplanations;
  const reading = guided && step?.type === "code";
  const mode = useMemo(() => sceneMode(lesson), [lesson]);
  const generic = mode === "generic";
  const isCallMode = mode === "recursion" || generic;
  const showTree =
    mode === "recursion" ||
    (generic &&
      (lesson.components.includes("blocks") ||
        lesson.components.includes("tree") ||
        lesson.components.includes("tokens") ||
        lesson.components.includes("arrows")));
  const showStack = mode === "recursion" || (generic && lesson.components.includes("stack"));
  const showTokens =
    mode === "recursion" ||
    lesson.components.includes("tokens") ||
    lesson.components.includes("blocks");
  const state = useMemo(() => deriveSceneState(lesson, stepIndex), [lesson, stepIndex]);
  const readingCell = reading && (step.effect?.kind === "evaluate" || step.effect?.kind === "check")
    && step.effect.reads?.includes("arr");
  const arrayState = useMemo(() => {
    if (mode !== "array") return null;
    const array = deriveArrayState(lesson, stepIndex, guided);
    const mid = array?.pointers.find(pointer => pointer.label === "mid");
    if (array && mid && readingCell) array.states[mid.index] = "active";
    return array;
  }, [lesson, mode, stepIndex, guided, readingCell]);
  const queueState = useMemo(
    () => (mode === "queue" ? deriveQueueState(lesson, stepIndex) : null),
    [lesson, mode, stepIndex],
  );

  const calls = useMemo(() => callLayout(
    deriveSceneState(lesson, lesson.trace.length - 1).calls, showTree, showStack,
  ), [lesson, showTree, showStack]);
  const queue = useMemo(() => {
    let size = 0;
    let peak = 0;
    for (const event of lesson.trace) {
      if (event.type === "enqueue") peak = Math.max(peak, ++size);
      if (event.type === "dequeue") size = Math.max(0, size - 1);
    }
    return queueLayout(peak);
  }, [lesson]);
  const home = useMemo(() => {
    if (lesson.data?.view) {
      const n = lesson.data.array?.length ?? 1;
      const pattern = lesson.data.view === "pattern";
      const tree = ["heap", "segments", "fenwick"].includes(lesson.data.view);
      const half = tree ? 5.3 : Math.max(3.1, n * .72 + .15);
      return { left: -half, right: half + (pattern ? 2.88 : 0), bottom: -2.6, top: 2.7 };
    }
    if (mode === "array") return arrayBounds(lesson.data?.array?.length ?? 0);
    if (mode === "queue") return queue.bounds;
    return calls.bounds;
  }, [mode, lesson, calls, queue]);

  const previousDiagram = useMemo(() => diagram && stepIndex > 0 ? diagramAt(lesson, stepIndex - 1) : null,
    [lesson, stepIndex, diagram]);
  const previousArray = useMemo(() => !diagram && mode === "array" && stepIndex > 0
    ? deriveArrayState(lesson, stepIndex - 1, guided) : null, [lesson, mode, stepIndex, guided, diagram]);
  const speed = usePlayerStore(s => s.speed);
  const seconds = stepOverride === undefined ? EVENT_SECONDS / speed : onPick ? 0.78 : 1.15;
  const clock = useStepClock(lesson, stepIndex, seconds, connected);
  const activeCall = state.calls.find(call => call.id === state.activeId);
  const followTarget: Vec3 | null = !isCallMode ? null : focus === "stack" ? [calls.stackX, 0, 0]
    : focus === "tree" ? [0, 0, 0]
    : stepOverride === undefined && activeCall ? [activeCall.x, activeCall.y, 0] : null;
  if (!connected) return null;

  const groundY = isCallMode || diagram ? home.bottom - 0.1 : -1.15;

  const pickCall = onPick
    ? (id: number) => onPick({ kind: "call", id })
    : undefined;
  const pickCell = onPick
    ? (index: number) => onPick({ kind: "cell", index })
    : undefined;
  const pickQueueItem = onPick
    ? (id: string | number) => {
        const item = queueState?.items.find((entry) => entry.id === id);
        if (item) onPick({ kind: "queue", label: item.label });
      }
    : undefined;

  return (
    <>
      <CameraRig
        home={home}
        followTarget={followTarget}
        allowFollow={stepOverride === undefined}
      />

      {isCallMode ? (
        <>
          {showTree ? <CallTree state={state} clock={clock} layout={calls} generic={generic} onPick={pickCall} /> : null}
          {showStack ? <CallStack state={state} clock={clock} layout={calls} generic={generic} onPick={pickCall} /> : null}
          {showTokens && state.token ? (
            <ReturnToken token={state.token} clock={clock} fromStack={showStack}
              final={state.activeId === null} dockY={calls.dockY} generic={generic} />
          ) : null}
        </>
      ) : null}

      {diagram ? (
        <DiagramPart diagram={diagram} previous={previousDiagram} clock={clock} onSelect={pickCell}
          onInspect={onInspect} selectedKey={selectedKey}
          onSelectedKeyChange={onSelectedKeyChange} />
      ) : mode === "array" && arrayState ? (
        <group position={[0, 0.15, 0]}>
          <ArrayPart
            clock={clock}
            previous={previousArray?.pointers ?? []}
            previousValues={previousArray?.values}
            indexed={lesson.input?.type === "numberArray"}
            values={arrayState.values}
            states={arrayState.states}
            pointers={arrayState.pointers}
            onSelect={pickCell}
          />
        </group>
      ) : null}

      {mode === "queue" && queueState ? (
        <group position={[0, 0.15, 0]}>
          <QueuePart
            gate={queue.gate}
            clock={clock}
            items={queueState.items}
            enteringId={reading ? null : queueState.enteringId}
            leavingId={queueState.leavingId}
            onSelect={pickQueueItem}
          />
        </group>
      ) : null}

      <Grid
        position={[0, groundY, 0]}
        args={[30, 30]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#e5e9fb"
        sectionSize={2.5}
        sectionThickness={0.8}
        sectionColor="#d7ddf8"
        fadeDistance={26}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, groundY + 0.01, 0]}
        opacity={0.22}
        scale={12}
        blur={2.4}
        far={5}
        color="#7c88cf"
      />
    </>
  );
}

type Props = {
  lesson: Lesson;
  diagram: Diagram | null;
  stepOverride?: number;
  focus?: SceneFocus;
  onPick?: (pick: ScenePick) => void;
  onInspect?: (mark: Mark, point?: { clientX: number; clientY: number }) => void;
  selectedKey?: string | null;
  onSelectedKeyChange?: (key: string | null) => void;
};

/** 3D canvas for one lesson: recursion tree/stack, array, or queue. */
export default function SimulateScene({
  lesson,
  diagram,
  stepOverride,
  focus = null,
  onPick,
  onInspect,
  selectedKey,
  onSelectedKeyChange,
}: Props) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0.55, 1.05, 12], fov: FOV }}
      aria-label={`3D simulation of ${lesson.title}`}
    >
      <ambientLight intensity={0.95} />
      <hemisphereLight args={["#ffffff", "#dfe4ff", 1.05]} />
      <directionalLight
        position={[5, 9, 7]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-6, 2, 4]} intensity={30} color="#8b5cf6" />

      <SimulationContent
        diagram={diagram}
        lesson={lesson}
        stepOverride={stepOverride}
        focus={focus}
        onPick={onPick}
        onInspect={onInspect}
        selectedKey={selectedKey}
        onSelectedKeyChange={onSelectedKeyChange}
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={4}
        maxDistance={1000}
      />
    </Canvas>
  );
}
