/** What the learner clicked in the 3D scene during Practice. */
export type ScenePick =
  | { kind: "call"; id: number }
  | { kind: "cell"; index: number }
  | { kind: "queue"; label: string };
