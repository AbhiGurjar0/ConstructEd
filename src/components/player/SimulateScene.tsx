"use client";

import { useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { Lesson } from "@/lib/lesson/schema";
import { deriveSceneState } from "@/lib/player/derive";
import { deriveArrayState } from "@/lib/player/deriveArray";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import type { ScenePick } from "@/lib/practice/types";
import { usePlayerStore } from "@/store/player";
import ArrayPart from "../three/ArrayPart";
import CallTree, { TREE_SHIFT_X } from "../three/CallTree";
import CallStack, { STACK_X } from "../three/CallStack";
import QueuePart from "../three/QueuePart";
import ReturnToken from "../three/ReturnToken";

export type SceneFocus = "tree" | "stack" | null;

type SceneMode = "recursion" | "array" | "queue" | "generic";
type Vec3 = [number, number, number];
type HomeView = { target: Vec3; spanWidth: number; spanHeight: number };

const FOV = 42;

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
  home: HomeView;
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
  const desired = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);

  // Reset camera on first render, resize and when "Reset camera" is pressed.
  // The distance is computed from the scene span so desktop and phone both fit.
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const halfFov = THREE.MathUtils.degToRad(FOV / 2);
    const distanceForWidth = home.spanWidth / 2 / (Math.tan(halfFov) * aspect);
    const distanceForHeight = home.spanHeight / 2 / Math.tan(halfFov);
    const distance = Math.max(distanceForWidth, distanceForHeight, 6) * 1.15;
    lookAt.set(home.target[0], home.target[1], home.target[2]);
    camera.position.set(home.target[0], home.target[1] + 1.3, home.target[2] + distance);
    camera.lookAt(lookAt);
    if (controls) {
      controls.target.copy(lookAt);
      controls.update();
    }
  }, [camera, controls, resetCount, size.width, size.height, home, lookAt]);

  // Follow mode: smoothly move the look-at point to the active call.
  useFrame((_, rawDelta) => {
    if (!controls || !follow || !followTarget) return;
    const delta = Math.min(rawDelta, 0.05);
    desired.set(followTarget[0], followTarget[1], followTarget[2]);
    controls.target.lerp(desired, Math.min(1, delta * 4));
    controls.update();
  });

  return null;
}

type ContentProps = {
  lesson: Lesson;
  stepOverride?: number;
  focus: SceneFocus;
  onPick?: (pick: ScenePick) => void;
};

function SimulationContent({ lesson, stepOverride, focus, onPick }: ContentProps) {
  const storeStep = usePlayerStore((s) => s.stepIndex);
  const stepIndex = stepOverride ?? storeStep;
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
  const arrayState = useMemo(
    () => (mode === "array" ? deriveArrayState(lesson, stepIndex) : null),
    [lesson, mode, stepIndex],
  );
  const queueState = useMemo(
    () => (mode === "queue" ? deriveQueueState(lesson, stepIndex) : null),
    [lesson, mode, stepIndex],
  );

  const home = useMemo<HomeView>(() => {
    if (isCallMode && focus === "tree") {
      return {
        target: [TREE_SHIFT_X, 0, 0],
        spanWidth: generic ? 8 : 3.4,
        spanHeight: 5.2,
      };
    }
    if (isCallMode && focus === "stack") {
      return { target: [STACK_X, 0, 0], spanWidth: 3.2, spanHeight: 4.8 };
    }
    if (mode === "generic") {
      if (showStack) return { target: [0.55, -0.35, 0], spanWidth: 10, spanHeight: 5.2 };
      return { target: [TREE_SHIFT_X, 0, 0], spanWidth: 8, spanHeight: 5.2 };
    }
    if (mode === "array") return { target: [0, 0.25, 0], spanWidth: 9, spanHeight: 3.4 };
    if (mode === "queue") return { target: [0, 0.25, 0], spanWidth: 12, spanHeight: 3.4 };
    return { target: [0.55, -0.35, 0], spanWidth: 7.2, spanHeight: 5.2 };
  }, [mode, focus, generic, isCallMode, showStack]);

  const activeCall =
    isCallMode ? (state.calls.find((call) => call.id === state.activeId) ?? null) : null;
  const followTarget: Vec3 | null = activeCall
    ? [TREE_SHIFT_X + activeCall.x, activeCall.y, 0]
    : null;
  const groundY = isCallMode ? -2.5 : -1.15;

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
          {showTree ? <CallTree state={state} generic={generic} onPick={pickCall} /> : null}
          {showStack ? <CallStack state={state} generic={generic} onPick={pickCall} /> : null}
          {showTokens && state.token ? (
            <ReturnToken key={stepIndex} token={state.token} generic={generic} />
          ) : null}
        </>
      ) : null}

      {mode === "array" && arrayState ? (
        <group position={[0, 0.15, 0]}>
          <ArrayPart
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
            items={queueState.items}
            enteringId={queueState.enteringId}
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
        cellColor="#1e2740"
        sectionSize={2.5}
        sectionThickness={0.8}
        sectionColor="#2c3a63"
        fadeDistance={26}
        fadeStrength={1.2}
        infiniteGrid
      />
      <ContactShadows
        position={[0, groundY + 0.01, 0]}
        opacity={0.45}
        scale={12}
        blur={2.4}
        far={5}
        color="#02030a"
      />
    </>
  );
}

type Props = {
  lesson: Lesson;
  stepOverride?: number;
  focus?: SceneFocus;
  onPick?: (pick: ScenePick) => void;
};

/** 3D canvas for one lesson: recursion tree/stack, array, or queue. */
export default function SimulateScene({
  lesson,
  stepOverride,
  focus = null,
  onPick,
}: Props) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0.55, 1.05, 12], fov: FOV }}
      aria-label={`3D simulation of ${lesson.title}`}
    >
      <color attach="background" args={["#0b0d17"]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[5, 9, 7]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-6, 2, 4]} intensity={30} color="#8b5cf6" />

      <SimulationContent
        lesson={lesson}
        stepOverride={stepOverride}
        focus={focus}
        onPick={onPick}
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={4}
        maxDistance={40}
      />
    </Canvas>
  );
}
