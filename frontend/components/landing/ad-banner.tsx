"use client";

import { useEffect } from "react";
import { ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Advertisement } from "@/lib/types";

export function AdBanner({ placement = "landing" }: { placement?: string }) {
  const { data } = useApi<Advertisement[]>(`/ads?placement=${placement}`, { auth: "none" });
  const ads = data ?? [];

  useEffect(() => {
    ads.forEach((ad) => {
      api(`/ads/${ad.id}/impression`, { method: "POST", auth: "none" }).catch(() => undefined);
    });
  }, [ads]);

  if (ads.length === 0) return null;

  return (
    <section className="container-page pb-10">
      <div className="flex items-center justify-between pb-2">
        <span className="text-[10px] font-medium text-muted">تبلیغات</span>
        <span className="text-[9px] text-muted/60">پشتیبانی از نذری‌یاب</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ads.map((ad) => {
          const content = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ad.image_url} alt={ad.title} className="h-full w-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
                <p className="text-sm font-bold drop-shadow">{ad.title}</p>
                {ad.target_url ? <ExternalLink className="h-4 w-4 shrink-0 opacity-80" /> : null}
              </div>
              <span className="absolute right-3 top-3 rounded-full bg-black/40 px-2 py-0.5 text-[9px] text-white backdrop-blur">تبلیغ</span>
            </>
          );

          return ad.target_url ? (
            <a
              key={ad.id}
              href={ad.target_url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => api(`/ads/${ad.id}/click`, { method: "POST", auth: "none" }).catch(() => undefined)}
              className="relative aspect-[16/6] overflow-hidden rounded-2xl border border-line/70 bg-surface-2"
            >
              {content}
            </a>
          ) : (
            <div key={ad.id} className="relative aspect-[16/6] overflow-hidden rounded-2xl border border-line/70 bg-surface-2">
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}
