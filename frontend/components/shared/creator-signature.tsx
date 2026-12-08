import { Github, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

export function CreatorSignature({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-5 text-xs text-muted",
        className,
      )}
    >
      <p className="flex flex-wrap items-center gap-1.5">
        <span>made by</span>
        <a
          href="https://github.com/amiraligrr"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md px-1 font-bold text-ink transition hover:text-brand"
        >
          <Github className="h-3.5 w-3.5" aria-hidden />
          Amiraligrr
        </a>
        <span>for everyone, everywhere</span>
      </p>
      <a
        href="mailto:founder@yourlifeos.ir"
        className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 font-medium transition hover:text-brand"
      >
        <Mail className="h-3.5 w-3.5" aria-hidden />
        founder@yourlifeos.ir
      </a>
      {compact ? null : (
        <span className="hidden text-[10px] text-muted/70 sm:inline">© {new Date().getFullYear()} نذری‌یاب</span>
      )}
    </div>
  );
}
