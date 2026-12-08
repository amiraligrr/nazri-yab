import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  icon: Icon,
  value,
  label,
  hint,
  tone = "brand",
  className,
}: {
  icon: LucideIcon;
  value: string | number;
  label: string;
  hint?: string;
  tone?: "brand" | "accent";
  className?: string;
}) {
  return (
    <div className={cn("card flex items-center gap-4 p-5", className)}>
      <div
        className={cn(
          "grid h-12 w-12 shrink-0 place-items-center rounded-2xl",
          tone === "brand" ? "bg-brand/10 text-brand" : "bg-accent/15 text-accent",
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xl font-extrabold leading-tight text-ink">{value}</p>
        <p className="mt-1 text-xs font-medium text-muted">{label}</p>
        {hint ? <p className="mt-0.5 text-[10px] text-muted/70">{hint}</p> : null}
      </div>
    </div>
  );
}
