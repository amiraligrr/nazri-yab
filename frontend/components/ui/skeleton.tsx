import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-surface-2",
        "after:absolute after:inset-0 after:-translate-x-full after:animate-shimmer after:bg-gradient-to-l after:from-transparent after:via-white/30 after:to-transparent dark:after:via-white/5",
        className,
      )}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="card overflow-hidden p-4">
      <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
      <div className="mt-4 space-y-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}
