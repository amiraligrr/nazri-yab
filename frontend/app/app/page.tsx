"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LocateFixed, MapPinned, Plus, Search, SlidersHorizontal, Store, UtensilsCrossed, X } from "lucide-react";
import { buildQuery, getUserToken } from "@/lib/api";
import { useApi, useDebounced, useMounted, usePagedApi } from "@/lib/hooks";
import type { City, Province, ReportSummary, User } from "@/lib/types";
import { FOOD_LABELS, REPORT_TYPE_LABELS } from "@/lib/labels";
import { faNum } from "@/lib/utils";
import { ReportCard } from "@/components/shared/report-card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

const foodOptions = Object.entries(FOOD_LABELS) as [keyof typeof FOOD_LABELS, string][];

export default function AppHomePage() {
  const mounted = useMounted();
  const loggedIn = mounted && Boolean(getUserToken());

  const { data: me } = useApi<{ user: User }>(loggedIn ? "/users/me" : null);
  const { data: provinces } = useApi<Province[]>("/provinces", { auth: "none" });

  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q, 450);
  const [food, setFood] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(20);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data: cities } = useApi<City[]>(province ? `/cities?province_id=${province}` : null, { auth: "none" });

  const path = useMemo(
    () =>
      `/reports${buildQuery({
        q: debouncedQ,
        food_category: food,
        province_id: province,
        city_id: city,
        lat: coords?.lat,
        lng: coords?.lng,
        radius_km: coords ? radius : undefined,
        page,
        per_page: 12,
      })}`,
    [debouncedQ, food, province, city, coords, radius, page],
  );

  const { page: result, loading, error, reload } = usePagedApi<ReportSummary>(path, { auth: "none" });
  const items = result?.items ?? [];
  const pagination = result?.meta?.pagination;

  function locate() {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("مرورگر شما از موقعیت مکانی پشتیبانی نمی‌کند. شهر را دستی انتخاب کنید.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
        setProvince("");
        setCity("");
        setPage(1);
      },
      () => {
        setGeoError("اجازه دسترسی به موقعیت داده نشد. می‌توانید شهر را دستی انتخاب کنید.");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }

  const hasFilters = Boolean(q || food || province || city || coords);

  return (
    <div className="container-page pt-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted">
            {me ? `سلام ${me.user.first_name} 👋` : "به نذری‌یاب خوش آمدی"}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold sm:text-3xl">نذری‌های نزدیک تو</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-7 text-muted">
            فقط محل‌هایی که تیم نذری‌یاب تأیید کرده و همین حالا فعال‌اند. با جستجو یا انتخاب شهر، نزدیک‌ترین سفره را پیدا
            کن.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ButtonLink href="/app/map" variant="outline" size="sm">
            <MapPinned className="h-4 w-4" />
            نمایش روی نقشه
          </ButtonLink>
          <ButtonLink href="/app/reports/new" size="sm" className="hidden sm:inline-flex">
            <Plus className="h-4 w-4" />
            ثبت نذری
          </ButtonLink>
        </div>
      </div>

      <div className="sticky top-[72px] z-30 -mx-5 mt-5 border-b border-line/60 bg-canvas/90 px-5 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder="جستجوی نام، غذا یا آدرس…"
              className="input-base h-11 pr-10 text-[13px]"
              aria-label="جستجو"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="پاک‌کردن جستجو"
                className="absolute left-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-surface-2 text-muted"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((value) => !value)}
            className={`inline-flex h-11 items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition ${
              filtersOpen || hasFilters ? "border-brand/40 bg-brand/5 text-brand" : "border-line bg-surface text-muted"
            }`}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal className="h-4 w-4" />
            فیلتر
            {hasFilters ? <span className="h-1.5 w-1.5 rounded-full bg-brand" /> : null}
          </button>
          <button
            type="button"
            onClick={locate}
            className={`inline-flex h-11 items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition ${
              coords ? "border-brand/40 bg-brand/5 text-brand" : "border-line bg-surface text-muted"
            }`}
            title="نزدیک من"
          >
            <LocateFixed className="h-4 w-4" />
            <span className="hidden sm:inline">نزدیک من</span>
          </button>
        </div>

        {filtersOpen ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <select
              value={province}
              onChange={(event) => {
                setProvince(event.target.value);
                setCity("");
                setCoords(null);
                setPage(1);
              }}
              className="input-base h-11 text-[12px]"
              aria-label="استان"
            >
              <option value="">همه استان‌ها</option>
              {provinces?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={city}
              onChange={(event) => {
                setCity(event.target.value);
                setPage(1);
              }}
              disabled={!province}
              className="input-base h-11 text-[12px] disabled:opacity-50"
              aria-label="شهر"
            >
              <option value="">همه شهرها</option>
              {cities?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={radius}
              onChange={(event) => {
                setRadius(Number(event.target.value));
                setPage(1);
              }}
              disabled={!coords}
              className="input-base h-11 text-[12px] disabled:opacity-50"
              aria-label="شعاع جستجو"
            >
              {[5, 10, 20, 40].map((value) => (
                <option key={value} value={value}>
                  شعاع {value} کیلومتر
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setFood("");
              setPage(1);
            }}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
              food === "" ? "border-brand bg-brand text-white dark:text-[#06120f]" : "border-line bg-surface text-muted"
            }`}
          >
            همه
          </button>
          {foodOptions.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setFood(food === value ? "" : value);
                setPage(1);
              }}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                food === value ? "border-brand bg-brand text-white dark:text-[#06120f]" : "border-line bg-surface text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {geoError ? (
        <div className="mt-4">
          <Alert variant="warning">{geoError}</Alert>
        </div>
      ) : null}

      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs font-medium text-muted">
          {pagination ? `${faNum(pagination.total)} نذری فعال` : loading ? "در حال جستجو…" : "نتیجه‌ای نیست"}
          {coords ? ` در شعاع ${faNum(radius)} کیلومتری شما` : ""}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setFood("");
              setProvince("");
              setCity("");
              setCoords(null);
              setPage(1);
            }}
            className="text-[11px] font-semibold text-brand"
          >
            پاک‌کردن فیلترها
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="mt-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3].map((key) => (
            <CardSkeleton key={key} />
          ))}
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((report, index) => (
              <ReportCard key={report.public_id} report={report} priority={index < 2} />
            ))}
          </div>
          {pagination && pagination.total_pages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                قبلی
              </button>
              <span className="rounded-xl bg-surface-2 px-4 py-2 text-xs font-bold">
                {faNum(page)} از {faNum(pagination.total_pages)}
              </span>
              <button
                type="button"
                disabled={page >= pagination.total_pages}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="mt-4">
          <EmptyState
            icon={Store}
            title={hasFilters ? "برای این فیلترها نذری پیدا نشد" : "هنوز نذری فعالی ثبت نشده"}
            description={
              hasFilters
                ? "شهر یا دسته غذایی دیگری را امتحان کن؛ یا اگر نذری‌ای می‌شناسی که روی نقشه نیست، ثبتش کن."
                : "نذری‌یاب با گزارش مردم زنده می‌شود. اولین نذری نزدیک خودت را ثبت کن تا بعد از بررسی روی نقشه بیاید."
            }
            actionLabel="ثبت نذری جدید"
            actionHref="/app/reports/new"
          />
        </div>
      )}

      <section className="relative mt-12 overflow-hidden rounded-3xl border border-line/70 bg-gradient-to-l from-brand/10 via-surface to-accent/10 p-6 sm:p-8">
        <div className="absolute -left-6 -top-8 h-32 w-32 rounded-full bg-accent/20 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand">
              <UtensilsCrossed className="h-3.5 w-3.5" />
              سفره‌ای را می‌شناسی که روی نقشه نیست؟
            </p>
            <h2 className="mt-2 text-lg font-extrabold">با یک گزارش، مسیر خیلی‌ها را کوتاه کن</h2>
            <p className="mt-1.5 max-w-lg text-xs leading-6 text-muted">
              ثبت گزارش کمتر از یک دقیقه طول می‌کشد. بعد از بررسی تیم، محل روی نقشه عمومی نمایش داده می‌شود.
            </p>
          </div>
          <ButtonLink href="/app/reports/new" size="md">
            ثبت نذری
            <ArrowLeft className="h-4 w-4" />
          </ButtonLink>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap gap-3 text-[10px] text-muted">
        {Object.entries(REPORT_TYPE_LABELS).map(([key, label]) => (
          <span key={key} className="rounded-full border border-line/70 bg-surface/50 px-2.5 py-1">
            {label}
          </span>
        ))}
        <Link href="/app/map" className="inline-flex items-center gap-1 font-semibold text-brand">
          کاوش روی نقشه
          <ArrowLeft className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
