"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  Flag,
  ImageOff,
  MapPin,
  Navigation,
  Share2,
  ShieldAlert,
  Pencil,
  UtensilsCrossed,
} from "lucide-react";
import { ApiError, api, getUserToken } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { useQueryParam } from "@/lib/use-query";
import type { ReportDetail, ReportSummary } from "@/lib/types";
import { FOOD_LABELS, OWNERSHIP_LABELS, REPORT_TYPE_LABELS, STATUS_LABELS, STATUS_TONE } from "@/lib/labels";
import { cn, faNum, formatJalali, formatTime, relativeTime } from "@/lib/utils";
import { NazriMap } from "@/components/map/nazri-map";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { ErrorState } from "@/components/ui/states";
import { ReportCard } from "@/components/shared/report-card";

export default function ReportDetailPage() {
  const publicId = useQueryParam("id");
  const mine = useQueryParam("mine") === "1";
  const [loggedIn, setLoggedIn] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [closureOpen, setClosureOpen] = useState(false);
  const [closureReason, setClosureReason] = useState("");
  const [closureError, setClosureError] = useState<string | null>(null);
  const [closureSent, setClosureSent] = useState(false);
  const [closureLoading, setClosureLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editMenu, setEditMenu] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    setLoggedIn(Boolean(getUserToken()));
  }, []);


  const path = publicId ? (mine ? `/users/me/reports/${publicId}` : `/reports/${publicId}`) : null;
  const { data: report, loading, error, reload } = useApi<ReportDetail>(path, { auth: mine ? "user" : "none" });

  useEffect(() => {
    if (!report) return;
    const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nazriyab.amiraligrr.ir").replace(/\/$/, "");
    const canonical = `${site}/app/report?id=${report.public_id}`;
    const description = `نذری ${report.menu} در ${report.city.name}، ${report.address}؛ ساعت فعالیت ${formatTime(report.starts_at)} تا ${formatTime(report.ends_at)}. اطلاعات از نذری‌یاب.`;
    const previousTitle = document.title;

    function setMeta(selector: string, attribute: string, value: string) {
      let element = document.head.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement("meta");
        const [key, name] = selector.replace(/[\[\]"]/g, "").split("=");
        element.setAttribute(key, name);
        document.head.appendChild(element);
      }
      element.setAttribute(attribute, value);
    }

    document.title = `${report.title} | ${report.city.name} | نذری‌یاب`;
    setMeta('meta[name="description"]', "content", description);
    setMeta('meta[property="og:title"]', "content", report.title);
    setMeta('meta[property="og:description"]', "content", description);
    setMeta('meta[property="og:url"]', "content", canonical);
    if (report.images.length > 0) setMeta('meta[property="og:image"]', "content", report.images[0].url);

    let canonicalElement = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalElement) {
      canonicalElement = document.createElement("link");
      canonicalElement.rel = "canonical";
      document.head.appendChild(canonicalElement);
    }
    canonicalElement.href = canonical;

    const schema = {
      "@context": "https://schema.org",
      "@type": "FoodEstablishment",
      name: report.title,
      description,
      url: canonical,
      image: report.images[0]?.url ?? `${site}/og-image.png`,
      servesCuisine: report.menu,
      isAccessibleForFree: true,
      publicAccess: true,
      address: {
        "@type": "PostalAddress",
        streetAddress: report.address,
        addressLocality: report.city.name,
        addressRegion: report.province.name,
        addressCountry: "IR",
      },
      geo: { "@type": "GeoCoordinates", latitude: report.latitude, longitude: report.longitude },
      isPartOf: { "@type": "WebSite", name: "نذری‌یاب", url: site },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "نذری‌یاب", item: site },
          { "@type": "ListItem", position: 2, name: "نذری‌های نزدیک", item: `${site}/app/` },
          { "@type": "ListItem", position: 3, name: report.title, item: canonical },
        ],
      },
    };
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "nazri-report-schema";
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => {
      document.title = previousTitle;
      script.remove();
    };
  }, [report]);

  useEffect(() => {
    if (!report) return;
    setEditTitle(report.title);
    setEditMenu(report.menu);
    setEditDescription(report.description ?? "");
    setEditAddress(report.address);
  }, [report]);

  const { data: nearby } = useApi<ReportSummary[]>(
    report ? `/reports?lat=${report.latitude}&lng=${report.longitude}&radius_km=3&per_page=3` : null,
    { auth: "none" },
  );

  const points = useMemo(
    () =>
      report
        ? [
            {
              id: report.public_id,
              lat: report.latitude,
              lng: report.longitude,
              title: report.title,
              subtitle: report.menu,
              kind: report.report_type,
            },
          ]
        : [],
    [report],
  );

  async function share() {
    if (!report) return;
    const url = `${window.location.origin}/app/report?id=${report.public_id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: report.title, text: `${report.title} | نذری‌یاب`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareMessage("لینک کپی شد.");
    } catch {
      setShareMessage("اشتراک‌گذاری انجام نشد.");
    }
  }

  async function saveEdit() {
    if (!report) return;
    setEditSaving(true);
    setEditError(null);
    try {
      await api(`/reports/${report.public_id}`, {
        method: "PATCH",
        body: {
          title: editTitle.trim(),
          menu: editMenu.trim(),
          description: editDescription.trim() || null,
          address: editAddress.trim(),
        },
      });
      setEditOpen(false);
      reload();
    } catch (exception) {
      setEditError(exception instanceof ApiError ? exception.message : "ذخیره تغییرات انجام نشد.");
    } finally {
      setEditSaving(false);
    }
  }

  async function submitClosure() {
    if (!report) return;
    if (closureReason.trim().length > 500) {
      setClosureError("دلیل حداکثر ۵۰۰ کاراکتر است.");
      return;
    }
    setClosureLoading(true);
    setClosureError(null);

    try {
      await api(`/reports/${report.public_id}/closure-requests`, {
        method: "POST",
        body: { reason: closureReason.trim() || null },
      });
      setClosureSent(true);
      setClosureOpen(false);
    } catch (exception) {
      setClosureError(exception instanceof ApiError ? exception.message : "ثبت درخواست ممکن نشد.");
    } finally {
      setClosureLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container-page py-10">
        <div className="h-72 animate-pulse rounded-3xl bg-surface-2" />
        <div className="mt-4 h-8 w-2/3 animate-pulse rounded-xl bg-surface-2" />
        <div className="mt-3 h-24 animate-pulse rounded-2xl bg-surface-2" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="container-page py-16">
        <ErrorState
          message={error ?? "این نذری پیدا نشد یا فعالیت آن پایان یافته است."}
          onRetry={reload}
        />
        <div className="mt-6 text-center">
          <ButtonLink href="/app" variant="outline">
            بازگشت به نذری‌ها
          </ButtonLink>
        </div>
      </div>
    );
  }

  const images = report.images ?? [];
  const currentImage = images[activeImage];
  const isOwner = mine;

  return (
    <div className="container-page pt-5">
      <nav className="mb-4 flex items-center gap-1.5 text-[11px] text-muted">
        <Link href="/app" className="hover:text-ink">
          نذری‌ها
        </Link>
        <ArrowLeft className="h-3 w-3" />
        <span className="line-clamp-1 text-ink">{report.title}</span>
      </nav>

      {isOwner && report.status !== "approved" ? (
        <div className="mb-4">
          <Alert
            variant={report.status === "rejected" ? "error" : report.status === "needs_revision" ? "warning" : "info"}
            title={`وضعیت: ${STATUS_LABELS[report.status]}`}
          >
            {report.rejection_reason ?? "این گزارش هنوز در صف بررسی است و روی نقشه عمومی نمایش داده نمی‌شود."}
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div>
          <div className="relative overflow-hidden rounded-3xl border border-line/80 bg-gradient-to-br from-brand/15 via-surface-2 to-accent/15">
            <div className="aspect-[16/9] w-full">
              {currentImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentImage.url} alt={report.title} className="h-full w-full object-cover" />
              ) : report.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={report.image_url} alt={report.title} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-center text-muted">
                  <div>
                    <ImageOff className="mx-auto h-8 w-8 opacity-50" />
                    <p className="mt-2 text-xs">تصویری برای این نذری ثبت نشده</p>
                  </div>
                </div>
              )}
            </div>

            <div className="absolute right-3 top-3 flex gap-1.5">
              <Badge className="bg-white/90 text-ink shadow-sm backdrop-blur dark:bg-black/50 dark:text-white">
                {REPORT_TYPE_LABELS[report.report_type]}
              </Badge>
              <Badge className={cn("bg-white/90 shadow-sm backdrop-blur dark:bg-black/50", STATUS_TONE[report.status])}>
                {STATUS_LABELS[report.status]}
              </Badge>
            </div>

            <button
              type="button"
              onClick={share}
              className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-xl bg-black/40 px-3 py-2 text-[10px] font-semibold text-white backdrop-blur"
            >
              <Share2 className="h-3.5 w-3.5" />
              اشتراک
            </button>
          </div>

          {images.length > 1 ? (
            <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    "h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition",
                    activeImage === index ? "border-brand" : "border-transparent opacity-70",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          {shareMessage ? <p className="mt-2 text-[10px] text-brand">{shareMessage}</p> : null}

          <div className="mt-6">
            <h1 className="text-2xl font-extrabold leading-snug">{report.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <UtensilsCrossed className="h-4 w-4 text-brand" />
              {report.menu} · {FOOD_LABELS[report.food_category]}
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
              <span className="chip">
                <MapPin className="h-3.5 w-3.5 text-brand" />
                {report.province.name}، {report.city.name}
              </span>
              <span className="chip">
                <CalendarClock className="h-3.5 w-3.5 text-brand" />
                {formatJalali(report.starts_at)} تا {formatJalali(report.ends_at)}
              </span>
              <span className="chip">
                <Eye className="h-3.5 w-3.5 text-brand" />
                {faNum(report.view_count)} بازدید
              </span>
            </div>

            {report.description ? (
              <div className="mt-5 rounded-2xl border border-line/70 bg-surface p-4">
                <p className="text-[11px] font-bold text-muted">توضیحات</p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-8 text-ink">{report.description}</p>
              </div>
            ) : null}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line/70 bg-surface p-4">
                <p className="text-[10px] font-bold text-muted">زمان فعالیت امروز</p>
                <p className="mt-1.5 text-sm font-bold">
                  {formatTime(report.starts_at)} تا {formatTime(report.ends_at)}
                </p>
                <p className="mt-1 text-[10px] text-muted">آخرین به‌روزرسانی {relativeTime(report.created_at)}</p>
              </div>
              <div className="rounded-2xl border border-line/70 bg-surface p-4">
                <p className="text-[10px] font-bold text-muted">آدرس</p>
                <p className="mt-1.5 text-[12px] leading-6">{report.address}</p>
              </div>
            </div>

            {isOwner ? (
              <div className="mt-5 rounded-2xl border border-line/70 bg-surface p-4">
                <p className="text-[11px] font-bold">وضعیت مالکیت اعلام‌شده</p>
                <p className="mt-1 text-[12px] text-muted">{OWNERSHIP_LABELS[report.ownership]}</p>
                {["pending", "needs_revision"].includes(report.status) ? (
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-[11px] font-bold text-white dark:text-[#06120f]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    ویرایش گزارش
                  </button>
                ) : null}
                {report.history && report.history.length > 0 ? (
                  <div className="mt-3 space-y-2 border-t border-line/60 pt-3">
                    {report.history.slice(0, 4).map((item, index) => (
                      <div key={index} className="flex items-center justify-between gap-3 text-[10px]">
                        <span className="text-muted">
                          {STATUS_LABELS[item.to_status]}
                          {item.reason ? ` · ${item.reason}` : ""}
                        </span>
                        <span className="shrink-0 text-muted/70">{formatJalali(item.created_at, true)}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="mt-6 overflow-hidden rounded-3xl border border-line/80">
            <div className="h-56">
              <NazriMap points={points} lat={report.latitude} lng={report.longitude} zoom={15} interactive={false} />
            </div>
            <div className="flex items-center justify-between gap-3 bg-surface p-3">
              <span className="text-[10px] text-muted">موقعیت تقریبی محل روی نقشه</span>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${report.latitude},${report.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-[10px] font-bold text-white dark:text-[#06120f]"
              >
                <Navigation className="h-3.5 w-3.5" />
                مسیریابی
              </a>
            </div>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[92px]">
          <div className="card p-5">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                {report.is_active ? "همین حالا فعال" : "فعال نیست"}
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-6 text-muted">
              گزارش توسط تیم نذری‌یاب بررسی شده است. برای اطمینان از فعال بودن، قبل از حرکت تماس یا بررسی مجدد کنید.
            </p>

            <div className="mt-4 space-y-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${report.latitude},${report.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-bold text-white dark:text-[#06120f]"
              >
                <Navigation className="h-4 w-4" />
                مسیریابی
              </a>
              <button
                type="button"
                onClick={share}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-ink"
              >
                <Share2 className="h-4 w-4" />
                اشتراک‌گذاری
              </button>
            </div>

            <div className="mt-4 border-t border-line/60 pt-4">
              <p className="flex items-start gap-1.5 text-[10px] leading-5 text-muted">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                اگر این محل دیگر فعال نیست یا اطلاعاتش اشتباه است، به ما گزارش بده.
              </p>
              {report.is_active ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!loggedIn) {
                      setClosureError("برای ثبت گزارش پایان فعالیت باید وارد حساب خود شوید.");
                      setClosureOpen(true);
                      return;
                    }
                    setClosureOpen(true);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-accent"
                >
                  <Flag className="h-3.5 w-3.5" />
                  گزارش پایان فعالیت
                </button>
              ) : null}
            </div>
          </div>

          {mine ? (
            <div className="card p-5">
              <p className="text-[11px] font-bold">این گزارش برای توست</p>
              <p className="mt-1 text-[10px] leading-5 text-muted">می‌توانی وضعیت بررسی و تاریخچه را ببینی.</p>
              <Link href="/app/reports" className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-brand">
                همه گزارش‌های من
                <ArrowLeft className="h-3 w-3" />
              </Link>
            </div>
          ) : null}

          <div className="card p-5">
            <p className="text-[11px] font-bold">نذری‌های نزدیک</p>
            <div className="mt-3 space-y-2.5">
              {(nearby ?? [])
                .filter((item) => item.public_id !== report.public_id)
                .slice(0, 3)
                .map((item) => (
                  <Link
                    key={item.public_id}
                    href={`/app/report?id=${item.public_id}`}
                    className="block rounded-xl border border-line/60 bg-surface-2/30 p-2.5 transition hover:border-brand/25"
                  >
                    <p className="line-clamp-1 text-[11px] font-bold">{item.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-[9px] text-muted">
                      {item.menu} · {item.distance_km !== null ? `${faNum(item.distance_km)} کیلومتر` : item.city}
                    </p>
                  </Link>
                ))}
              {(nearby ?? []).length === 0 ? <p className="text-[10px] text-muted">در ۳ کیلومتری این محل نذری دیگری نیست.</p> : null}
            </div>
            <Link href="/app/map" className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-brand">
              دیدن روی نقشه
              <ArrowLeft className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </div>

      {!isOwner && (nearby ?? []).filter((item) => item.public_id !== report.public_id).length > 0 ? (
        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold">نذری‌های نزدیک این محل</h2>
            <Link href="/app" className="text-[10px] font-semibold text-brand">
              همه
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(nearby ?? [])
              .filter((item) => item.public_id !== report.public_id)
              .slice(0, 3)
              .map((item) => (
                <ReportCard key={item.public_id} report={item} />
              ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="ویرایش گزارش"
        description="پس از ذخیره، گزارش دوباره در صف بررسی قرار می‌گیرد."
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>انصراف</Button>
            <Button onClick={saveEdit} loading={editSaving}>ذخیره و ارسال برای بررسی</Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="عنوان" required>
            <Input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} maxLength={120} />
          </Field>
          <Field label="نوع غذا" required>
            <Input value={editMenu} onChange={(event) => setEditMenu(event.target.value)} maxLength={160} />
          </Field>
          <Field label="توضیحات">
            <Textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value.slice(0, 1000))} rows={3} />
          </Field>
          <Field label="آدرس" required>
            <Input value={editAddress} onChange={(event) => setEditAddress(event.target.value)} maxLength={255} />
          </Field>
          {editError ? <Alert variant="error">{editError}</Alert> : null}
        </div>
      </Modal>

      <Modal
        open={closureOpen}
        onClose={() => {
          setClosureOpen(false);
          setClosureError(null);
        }}
        title="گزارش پایان فعالیت"
        description="این گزارش به تیم بررسی می‌رود؛ تا تأیید مدیر، محل از نقشه حذف نمی‌شود."
        footer={
          <>
            <Button variant="outline" onClick={() => setClosureOpen(false)}>
              انصراف
            </Button>
            {loggedIn ? (
              <Button onClick={submitClosure} loading={closureLoading}>
                ثبت گزارش
              </Button>
            ) : (
              <ButtonLink href="/onboarding">ساخت پروفایل</ButtonLink>
            )}
          </>
        }
      >
        {closureSent ? (
          <Alert variant="success" title="ثبت شد">
            درخواست پایان فعالیت در صف بررسی قرار گرفت. نتیجه در گزارش‌های من قابل مشاهده است.
          </Alert>
        ) : !loggedIn ? (
          <Alert variant="warning">
            برای ثبت گزارش پایان فعالیت باید وارد حساب خود شوی. تأیید هویت با پیامک فعال نیست و فقط نشست فعلی معتبر است.
          </Alert>
        ) : (
          <div className="space-y-3">
            <p className="text-[12px] text-muted">اگر توضیحی داری (مثلاً پایان توزیع یا تغییر مکان) بنویس. اختیاری است.</p>
            <Textarea
              value={closureReason}
              onChange={(event) => setClosureReason(event.target.value.slice(0, 500))}
              placeholder="مثلاً: توزیع ساعت ۲۰ تمام شد و خیابان را جمع کردند."
              rows={4}
            />
            {closureError ? <p className="text-[11px] text-danger">{closureError}</p> : null}
            <p className="text-[10px] leading-5 text-muted">
              ثبت این گزارش به معنای حذف فوری محل نیست؛ تیم ابتدا بررسی می‌کند.
            </p>
          </div>
        )}
      </Modal>

      <div className="mt-10 flex items-center justify-center gap-2 text-[10px] text-muted">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
        اطلاعات این صفحه از سرور نذری‌یاب می‌آید و کش نشده است.
      </div>
    </div>
  );
}
