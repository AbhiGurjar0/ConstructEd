import { z } from "zod";
import type { LessonSummary } from "./lesson/summary";

export const avatarColors = {
  Blue: "#4157e9",
  Violet: "#8652d9",
  Teal: "#008682",
  Rose: "#cc437d",
};

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(40),
  bio: z.string().trim().max(110),
  color: z.enum(["Blue", "Violet", "Teal", "Rose"]),
  saved: z.array(z.string()),
});

export type Profile = z.infer<typeof profileSchema>;

const defaultProfile: Profile = {
  name: "Curious Learner",
  bio: "Exploring how code works, one concept at a time.",
  color: "Blue",
  saved: [],
};

export function parseProfile(raw: string | null): Profile {
  if (!raw) return defaultProfile;
  try {
    return profileSchema.safeParse(JSON.parse(raw)).data ?? defaultProfile;
  } catch {
    return defaultProfile;
  }
}

export function lessonProgress(lessons: LessonSummary[], completed: string[], saved: string[]) {
  const done = new Set(completed);
  const bookmarks = new Set(saved);
  const finished = lessons.filter((lesson) => done.has(lesson.topic));
  const savedLessons = lessons.filter((lesson) => bookmarks.has(lesson.topic));
  const remaining = lessons.filter((lesson) => !done.has(lesson.topic));
  const next = remaining.find((lesson) => bookmarks.has(lesson.topic))
    ?? remaining.find((lesson) => lesson.topic === "factorial")
    ?? remaining[0];
  return { finished, savedLessons, next };
}
