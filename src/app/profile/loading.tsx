import { PageSkeleton } from "@/components/site/PageSkeleton";

export default function Loading() {
  return <PageSkeleton label="Loading your profile" rows={4} back={false} />;
}
