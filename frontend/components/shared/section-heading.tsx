import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl", className)}>
      {eyebrow ? (
        <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-[11px] font-bold text-brand-strong dark:text-brand">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mt-4 text-balance text-2xl font-extrabold leading-[1.5] sm:text-3xl lg:text-[34px]">
        {title}
      </h2>
      {description ? <p className="mt-3 text-balance text-sm leading-8 text-muted sm:text-[15px]">{description}</p> : null}
    </div>
  );
}
