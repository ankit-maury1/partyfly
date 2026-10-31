import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="min-h-screen bg-(--pf-bg) px-4 py-8 sm:px-8">
      <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-pf-accent-soft">
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        <Skeleton className="mt-6 h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-72 max-w-full" />
        <div className="mt-8 grid w-full max-w-xl gap-3 sm:grid-cols-2">
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      </div>
    </main>
  );
}
