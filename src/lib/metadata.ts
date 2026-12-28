import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { loadLesson } from "./lesson/load";

const siteName = "Concept3D";
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const siteUrl = process.env.SITE_URL || (host && `https://${host}`);
export const metadataBase = new URL(siteUrl || `http://localhost:${process.env.PORT || 3000}`);

const preview = {
  url: "/concept3d.png",
  width: 1200,
  height: 630,
  alt: "Concept3D — See your code think. Learn algorithms in 3D, step by step.",
};

export function pageMetadata(path: string, label: string, description: string): Metadata {
  const title = path === "/" ? `${siteName} — ${label}` : `${label} | ${siteName}`;
  return {
    title,
    description,
    alternates: siteUrl ? { canonical: path } : undefined,
    openGraph: {
      type: "website",
      siteName,
      title,
      description,
      url: siteUrl ? path : undefined,
      images: [preview],
    },
    twitter: { card: "summary_large_image", title, description, images: [preview] },
  };
}

// Share a validated lesson between the page and its metadata for this render.
export const getPageLesson = cache((topic: string) => {
  const result = loadLesson(topic);
  if (!result.ok) notFound();
  return result.lesson;
});

export function lessonMetadata(topic: string, mode: "Explain" | "Simulate" | "Practice"): Metadata {
  const lesson = getPageLesson(topic);
  const descriptions = {
    Explain: lesson.summary || `Explore ${lesson.title} with a guided 3D explanation, one chapter at a time.`,
    Simulate: lesson.lineExplanations
      ? `Step through ${lesson.title} in 3D. Follow each line of code, track variables and see how different inputs change the result.`
      : `Run the 3D simulation for ${lesson.title}. Pause, rewind and inspect each step at your own pace.`,
    Practice: `Test your understanding of ${lesson.title} with interactive 3D questions and replay the steps behind each answer.`,
  };
  return pageMetadata(`/${mode.toLowerCase()}/${topic}`, `${lesson.title} · ${mode}`, descriptions[mode]);
}
