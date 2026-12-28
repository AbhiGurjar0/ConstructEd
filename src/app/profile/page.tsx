import ProfileView from "@/components/profile/ProfileView";
import { listLessonSummaries } from "@/lib/lesson/catalog";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/profile",
  "Your Profile",
  "Review your progress, revisit saved lessons and pick up where you left off in Concept3D.",
);

export default function ProfilePage() {
  return <ProfileView lessons={listLessonSummaries()} />;
}
