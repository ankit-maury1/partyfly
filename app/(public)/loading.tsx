import { HomePageSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="min-h-screen overflow-hidden bg-(--pf-bg)">
      <HomePageSkeleton />
    </div>
  );
}
