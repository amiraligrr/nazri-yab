"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
    try {
      localStorage.setItem("nazri-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent("nazri:theme", { detail: next ? "dark" : "light" }));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "روشن‌کردن حالت روشن" : "فعال‌کردن حالت تاریک"}
      className={cn(
        "grid h-10 w-10 place-items-center rounded-xl border border-line/80 bg-surface/70 text-muted transition hover:border-brand/30 hover:text-ink",
        className,
      )}
    >
      {mounted ? (
        dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
      ) : (
        <span className="h-4 w-4" />
      )}
    </button>
  );
}
