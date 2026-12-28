import { getPageLesson, lessonMetadata } from "@/lib/metadata";
import ExplainPlayer from "@/components/explain/ExplainPlayer";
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
  return lessonMetadata((await params).topic, "Explain");
}

export default async function ExplainPage({ params }: PageProps) {
  const { topic } = await params;
  const lesson = getPageLesson(topic);
  return <ExplainPlayer key={lesson.topic} lesson={lesson} />;
}
