import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "accent" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand text-white shadow-[0_16px_36px_-16px_rgb(var(--brand)/0.8)] hover:bg-brand-strong focus-visible:ring-brand/40 dark:text-[#06120f]",
  secondary:
    "bg-surface-2 text-ink hover:bg-line/60 border border-line/70",
  outline:
    "border border-line bg-transparent text-ink hover:border-brand/40 hover:bg-brand/5",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  accent:
    "bg-accent text-[#241a08] shadow-[0_16px_36px_-16px_rgb(var(--accent)/0.9)] hover:brightness-105",
  danger: "bg-danger text-white hover:bg-red-700",
};

const sizes: Record<Size, string> = {
  sm: "h-9 rounded-xl px-3.5 text-xs gap-1.5",
  md: "h-11 rounded-2xl px-5 text-sm gap-2",
  lg: "h-13 rounded-2xl px-7 text-[15px] gap-2.5",
  icon: "h-10 w-10 rounded-xl",
};

export function buttonStyles(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-all duration-200 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
});

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  external,
  ...props
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
  external?: boolean;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles(variant, size, className)}
        {...props}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={buttonStyles(variant, size, className)}>
      {children}
    </Link>
  );
}
