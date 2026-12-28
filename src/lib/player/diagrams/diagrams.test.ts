import { describe, expect, it } from "vitest";
import { buildAdvancedLessons } from "../../../../scripts/advanced-lessons";
import { runTrace } from "../../trace/runners";
import type { Lesson } from "../../lesson/schema";
import { diagramAt } from "./index";

const lessons = buildAdvancedLessons();
const byTopic = new Map(lessons.map(lesson => [lesson.topic, lesson]));

function allDiagrams(topic: string) {
  const lesson = byTopic.get(topic);
  if (!lesson) throw new Error("Unknown topic " + topic);
  return lesson.trace.map((_, index) => {
    const diagram = diagramAt(lesson, index);
    if (!diagram) throw new Error(`${topic} step ${index} has no diagram`);
    return diagram;
  });
}

describe("advanced algorithm diagrams", () => {
  it("gives every advanced lesson its own view and renders every step", () => {
    expect(lessons).toHaveLength(20);
    expect(new Set(lessons.map(lesson => lesson.data?.view)).size).toBe(lessons.length);
    for (const lesson of lessons) {
      expect(lesson.data?.view, lesson.topic).toBeTruthy();
      for (let index = 0; index < lesson.trace.length; index++) {
        const diagram = diagramAt(lesson, index);
        expect(diagram, `${lesson.topic} step ${index}`).not.toBeNull();
        expect(diagram!.view).toBe(lesson.data!.view);
        expect(diagram!.inputs).toHaveLength(lesson.data!.array!.length);
      }
    }
  });

  it("shows the opening diagram for reading steps before the first change", () => {
    for (const lesson of lessons) {
      const first = diagramAt(lesson, 0);
      const before = diagramAt(lesson, -1);
      expect(before?.view).toBe(first?.view);
      expect(before?.inputs).toEqual(first?.inputs);
    }
  });

  it("draws LIS as a rising graph with connected points", () => {
    const diagram = allDiagrams("longest-increasing-subsequence").at(-1)!;
    expect(new Set(diagram.inputs.map(mark => mark.y)).size).toBeGreaterThan(1);
    expect(diagram.edges.some(edge => edge.flow)).toBe(true);
  });

  it("draws heap sort as a binary tree", () => {
    const diagrams = allDiagrams("heap-sort");
    expect(diagrams.some(diagram => diagram.edges.length > 0)).toBe(true);
    expect(new Set(diagrams[0]!.inputs.map(mark => mark.y)).size).toBeGreaterThan(1);
  });

  it("draws trapping rain water as buildings with filled water", () => {
    expect(allDiagrams("trapping-rain-water")
      .some(diagram => diagram.bands.some(band => band.tone === "water" && band.fill))).toBe(true);
  });

  it("draws the sliding window as a moving transparent frame", () => {
    const diagrams = allDiagrams("sliding-window-maximum");
    const frames = diagrams.filter(diagram => diagram.bands.some(band => band.key === "window"));
    expect(frames.length).toBeGreaterThan(1);
    expect(new Set(frames.map(diagram => diagram.bands.find(band => band.key === "window")!.x)).size)
      .toBeGreaterThan(1);
  });

  it("draws KMP as two sliding rows with matching characters", () => {
    const diagram = allDiagrams("kmp-search").at(-1)!;
    const tiles = diagram.extras.filter(mark => mark.shape === "tile");
    expect(tiles.length).toBeGreaterThan(0);
    expect(diagram.edges.some(edge => edge.flow)).toBe(true);
  });

  it("draws the segment tree as a hierarchy with highlighted nodes", () => {
    const diagrams = allDiagrams("segment-tree");
    expect(diagrams.some(diagram => diagram.edges.length > 0)).toBe(true);
    expect(diagrams.some(diagram => [...diagram.inputs, ...diagram.extras]
      .some(mark => mark.note === "✓" && mark.tone === "mint"))).toBe(true);
  });

  it("draws the largest rectangle as a histogram with its best rectangle", () => {
    const diagrams = allDiagrams("largest-rectangle");
    expect(diagrams[0]!.inputs.every(mark => mark.shape === "bar")).toBe(true);
    expect(diagrams.some(diagram => diagram.bands.some(band => band.key === "best"))).toBe(true);
  });

  it("draws stock trading as a price chart with buy and sell markers", () => {
    const diagram = allDiagrams("stock-two-transactions").at(-1)!;
    expect(diagram.inputs.some(mark => mark.note === "Buy")).toBe(true);
    expect(diagram.inputs.some(mark => mark.note === "Sell")).toBe(true);
  });

  it("draws burst balloons as balloons popping in order", () => {
    const diagram = allDiagrams("burst-balloons").at(-1)!;
    expect(diagram.inputs.every(mark => mark.shape === "balloon")).toBe(true);
    expect(diagram.inputs.map(mark => mark.pop).sort((a, b) => (a ?? 0) - (b ?? 0)))
      .toEqual([0, 1, 2, 3]);
  });

  it("draws dynamic programming lessons as a calculation grid", () => {
    for (const topic of ["matrix-chain-multiplication", "palindrome-partitioning"]) {
      const diagram = allDiagrams(topic).at(-1)!;
      expect(diagram.extras.filter(mark => mark.key.startsWith("dp-")).length).toBeGreaterThan(5);
    }
  });

  it("draws the coin game as coins and the string lessons as linked tiles", () => {
    expect(allDiagrams("optimal-game-strategy")[0]!.inputs.every(mark => mark.shape === "coin")).toBe(true);
    expect(allDiagrams("manacher").some(diagram => diagram.edges.some(edge => edge.flow))).toBe(true);
    expect(allDiagrams("z-algorithm").some(diagram => diagram.edges.some(edge => edge.flow))).toBe(true);
  });

  it("keeps the same diagram view for a custom input", () => {
    const input = [1, 2, 1, 2, 1];
    for (const lesson of lessons) {
      const trace = runTrace(lesson.topic, input);
      const custom: Lesson = {
        ...lesson,
        trace,
        data: { view: lesson.data!.view, array: input },
      };
      for (let index = 0; index < trace.length; index++) {
        expect(diagramAt(custom, index), `${lesson.topic} custom step ${index}`).not.toBeNull();
      }
    }
  });
});
