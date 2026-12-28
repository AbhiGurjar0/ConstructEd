import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { VERIFIED_LESSON_BUILDERS } from "../src/lib/trace/verified-lessons";
import { buildAdvancedLessons } from "./advanced-lessons";

/**
 * Regenerate the verified lesson files from executed code traces.
 * Run with: npm run lessons:build
 */
function main(): void {
  const dir = join(process.cwd(), "content", "lessons");
  mkdirSync(dir, { recursive: true });

  const lessons = [...VERIFIED_LESSON_BUILDERS.map(build => build()), ...buildAdvancedLessons()];
  for (const lesson of lessons) {
    const file = join(dir, `${lesson.topic}.json`);
    writeFileSync(file, `${JSON.stringify(lesson, null, 2)}\n`, "utf8");
    console.log(`wrote ${file} (${lesson.trace.length} steps)`);
  }
}

main();
