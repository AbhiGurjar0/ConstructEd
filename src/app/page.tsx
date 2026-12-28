import HomeClient from "@/components/home/HomeClient";
import { listLessonSummaries } from "@/lib/lesson/catalog";
import { buildFactorialLesson } from "@/lib/trace/verified-lessons";

export default function HomePage() {
  const lessons = listLessonSummaries();
  // Real trace from the verified factorial code runner, built with n = 4 so the
  // preview shows factorial(4) → factorial(1).
  const demoLesson = buildFactorialLesson(4);

  return <HomeClient lessons={lessons} demoLesson={demoLesson} />;
}
