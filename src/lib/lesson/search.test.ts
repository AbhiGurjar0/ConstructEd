import { describe, expect, it } from "vitest";
import { groupLessonsByCategory, listLessonSummaries } from "./catalog";
import { findLessonForQuery } from "./search";

const lessons = listLessonSummaries();

describe("lesson catalog", () => {
  it("lists the three verified lessons", () => {
    expect(lessons.map((lesson) => lesson.topic).sort()).toEqual([
      "binary-search",
      "factorial",
      "queue-ticket-counter",
    ]);
    for (const lesson of lessons) {
      expect(lesson.title.length).toBeGreaterThan(0);
      expect(lesson.chapterCount).toBeGreaterThan(0);
      expect(lesson.stepCount).toBeGreaterThan(0);
      expect(lesson.keywords.length).toBeGreaterThan(0);
    }
  });

  it("groups lessons by category", () => {
    const groups = groupLessonsByCategory(lessons);
    expect(groups.map((group) => group.category).sort()).toEqual([
      "data-structures",
      "recursion",
      "searching",
    ]);
    for (const group of groups) {
      expect(group.lessons.every((lesson) => lesson.category === group.category)).toBe(true);
    }
  });
});

describe("findLessonForQuery", () => {
  it.each([
    ["How does recursion work?", "factorial"],
    ["Explain factorial", "factorial"],
    ["recursive call stack", "factorial"],
    ["factorials please", "factorial"],
    ["How does binary search work?", "binary-search"],
    ["Find 23 in a sorted array", "binary-search"],
    ["Queue at a ticket counter", "queue-ticket-counter"],
    ["Explain FIFO", "queue-ticket-counter"],
    ["binary-search", "binary-search"],
    ["queue-ticket-counter", "queue-ticket-counter"],
  ])("matches %j to %s", (query, topic) => {
    const result = findLessonForQuery(query, lessons);
    expect(result.match?.topic).toBe(topic);
    expect(result.suggestions).toEqual([]);
  });

  it("returns no match and three suggestions for unsupported concepts", () => {
    for (const query of [
      "How does merge sort work?",
      "How does breadth-first search work?",
      "How do I bake sourdough bread?",
      "What is a linked list?",
    ]) {
      const result = findLessonForQuery(query, lessons);
      expect(result.match).toBeNull();
      expect(result.suggestions).toHaveLength(3);
      expect(result.suggestions.every((lesson) => lesson.topic.length > 0)).toBe(true);
    }
  });

  it("returns the first three lessons as suggestions for an empty query", () => {
    const result = findLessonForQuery("   ", lessons);
    expect(result.match).toBeNull();
    expect(result.suggestions).toHaveLength(3);
  });

  it("handles an empty catalog safely", () => {
    expect(findLessonForQuery("factorial", [])).toEqual({ match: null, suggestions: [] });
  });
});
