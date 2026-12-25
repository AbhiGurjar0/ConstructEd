import { notFound } from "next/navigation";
import SimulatePlayer from "@/components/player/SimulatePlayer";
import { listLessonTopics, loadLesson } from "@/lib/lesson/load";

type PageProps = {
  params: Promise<{ topic: string }>;
};

/** Lesson pages are prerendered from content/; wait for the lesson before rendering. */
export const instant = false;

export function generateStaticParams() {
  return listLessonTopics().map((topic) => ({ topic }));
}

export default async function SimulatePage({ params }: PageProps) {
  const { topic } = await params;
  const result = loadLesson(topic);
  if (!result.ok) notFound();
  return <SimulatePlayer key={result.lesson.topic} lesson={result.lesson} />;
}
