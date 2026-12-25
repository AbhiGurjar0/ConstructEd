import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generatedLessonsDir, listGeneratedTopics, listVerifiedTopics } from "./load";
import { validateLesson, type Lesson } from "./schema";

/** Avoid overwriting a verified or already-generated topic by adding a numeric suffix. */
export function uniqueTopic(base: string, existing: Set<string>): string {
  if (!existing.has(base)) return base;
  for (let suffix = 2; suffix < 1000; suffix++) {
    const candidate = `${base}-${suffix}`;
    if (!existing.has(candidate)) return candidate;
  }
  throw new Error("Could not allocate a unique topic name");
}

/**
 * Save an AI-generated lesson to the generated lessons directory so it is paid
 * for only once. Refuses invalid lessons or anything not marked ai-generated.
 */
export function saveGeneratedLesson(lesson: Lesson): { lesson: Lesson; file: string } {
  if (lesson.reviewStatus !== "ai-generated") {
    throw new Error("Generated lessons must have reviewStatus \"ai-generated\"");
  }
  const dir = generatedLessonsDir();
  const existing = new Set([...listVerifiedTopics(), ...listGeneratedTopics()]);
  const topic = uniqueTopic(lesson.topic, existing);
  const candidate: Lesson = topic === lesson.topic ? lesson : { ...lesson, topic };
  const checked = validateLesson(candidate);
  if (!checked.ok) {
    throw new Error(`Refusing to save an invalid lesson: ${checked.errors.join("; ")}`);
  }
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${topic}.json`);
  writeFileSync(file, `${JSON.stringify(checked.lesson, null, 2)}\n`, "utf8");
  return { lesson: checked.lesson, file };
}
