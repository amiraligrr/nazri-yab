"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function AuthImage({
  src,
  alt,
  className,
  token,
}: {
  src: string;
  alt: string;
  className?: string;
  token?: string | null;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    const controller = new AbortController();

    async function load() {
      try {
        const auth = token ?? (typeof window !== "undefined" ? window.sessionStorage.getItem("nazri-admin-token") : null);
        const response = await fetch(src, {
          headers: auth ? { Authorization: `Bearer ${auth}` } : {},
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("failed");
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    load();

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, token]);

  if (failed) {
    return (
      <div className={cn("grid place-items-center bg-surface-2 text-[10px] text-muted", className)}>
        تصویر در دسترس نیست
      </div>
    );
  }

  if (!url) {
    return <div className={cn("animate-pulse bg-surface-2", className)} />;
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={className} />;
}
