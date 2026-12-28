import { describe, expect, it } from "vitest";
import { listLessonSummaries } from "./lesson/catalog";
import { lessonProgress, parseProfile } from "./profile";

describe("browser profile", () => {
  it("uses defaults when storage is missing or corrupted", () => {
    expect(parseProfile("{")).toEqual(parseProfile(null));
    expect(parseProfile('{"name":4}')).toEqual(parseProfile(null));
  });

  it("trims saved names and preserves bookmarks", () => {
    const profile = { ...parseProfile(null), name: " Ada ", saved: ["factorial"] };
    expect(parseProfile(JSON.stringify(profile))).toEqual({ ...profile, name: "Ada" });
  });

  const lessons = listLessonSummaries().filter((lesson) =>
    ["factorial", "binary-search", "queue-ticket-counter"].includes(lesson.topic),
  );

  it("prioritizes unfinished saved topics, ignoring obsolete or duplicate records", () => {
    const state = lessonProgress(lessons, ["missing", "binary-search", "binary-search"],
      ["missing", "binary-search", "queue-ticket-counter"]);
    expect(state.finished).toHaveLength(1);
    expect(state.savedLessons).toHaveLength(2);
    expect(state.next?.topic).toBe("queue-ticket-counter");
  });

  it("suggests factorial first and stops suggesting when everything is done", () => {
    expect(lessonProgress(lessons, [], []).next?.topic).toBe("factorial");
    expect(lessonProgress(lessons, lessons.map((item) => item.topic), []).next).toBeUndefined();
    expect(lessonProgress([], [], []).next).toBeUndefined();
  });
});
