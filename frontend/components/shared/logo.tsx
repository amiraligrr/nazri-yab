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
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" role="img" aria-label="نذری‌یاب">
        <defs>
          <linearGradient id="nz-logo-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgb(var(--brand))" />
            <stop offset="100%" stopColor="rgb(var(--brand-strong))" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="13" fill="url(#nz-logo-grad)" />
        <path
          d="M20 8.2c-4.1 0-7.4 3.3-7.4 7.4 0 5.4 6.1 11.6 7.4 12.8 1.3-1.2 7.4-7.4 7.4-12.8 0-4.1-3.3-7.4-7.4-7.4Z"
          fill="none"
          stroke="white"
          strokeWidth="1.7"
        />
        <path d="M14.6 20.7h10.8c0 3-2.4 5.4-5.4 5.4s-5.4-2.4-5.4-5.4Z" fill="white" />
        <path
          d="M17.3 15.9c-.7-1 .6-1.8 0-2.9M20 15.2c-.7-1 .6-1.8 0-2.9M22.7 15.9c-.7-1 .6-1.8 0-2.9"
          fill="none"
          stroke="white"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.9"
        />
      </svg>
      {markOnly ? null : (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-extrabold tracking-tight text-ink">نذری‌یاب</span>
          <span className="mt-1 text-[10px] font-medium text-muted">نذری نزدیک تو، با کمک مردم</span>
        </span>
      )}
    </span>
  );
}
