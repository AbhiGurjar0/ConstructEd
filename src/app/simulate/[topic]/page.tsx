import { getPageLesson, lessonMetadata } from "@/lib/metadata";
import SimulatePlayer from "@/components/player/SimulatePlayer";
import { listLessonTopics } from "@/lib/lesson/load";

type PageProps = {
  params: Promise<{ topic: string }>;
};

/** Lesson pages are prerendered from content/; wait for the lesson before rendering. */
export const instant = false;

export function generateStaticParams() {
  return listLessonTopics().map((topic) => ({ topic }));
}

export async function generateMetadata({ params }: PageProps) {
  return lessonMetadata((await params).topic, "Simulate");
}

export default async function SimulatePage({ params }: PageProps) {
  const { topic } = await params;
  const lesson = getPageLesson(topic);
  return <SimulatePlayer key={lesson.topic} lesson={lesson} />;
}
