import { cn } from "@/lib/utils";

export function Logo({
  className,
  markOnly = false,
}: {
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <img src="/icons/icon-96.png" alt="نذری‌یاب" width={40} height={40} className="h-10 w-10 shrink-0 rounded-[13px] object-cover" />
      {markOnly ? null : (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-extrabold tracking-tight text-ink">نذری‌یاب</span>
          <span className="mt-1 text-[10px] font-medium text-muted">نذری نزدیک تو، با کمک مردم</span>
        </span>
      )}
    </span>
  );
}
