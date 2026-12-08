"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Layers, LocateFixed, MapPin, Navigation, SearchX, X } from "lucide-react";
import { buildQuery } from "@/lib/api";
import { useApi, useDebounced } from "@/lib/hooks";
import type { City, ReportSummary } from "@/lib/types";
import { FOOD_LABELS } from "@/lib/labels";
import { faNum, formatTime } from "@/lib/utils";
import { NazriMap } from "@/components/map/nazri-map";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

const DEFAULT_CENTER = { lat: 35.6892, lng: 51.389 };
const foodOptions = Object.entries(FOOD_LABELS);

export default function MapPage() {
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [radius, setRadius] = useState(20);
  const [food, setFood] = useState("");
  const [cityId, setCityId] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [listVisible, setListVisible] = useState(true);
  const debouncedCenter = useDebounced(center, 500);

  const { data: cities } = useApi<City[]>("/cities", { auth: "none" });
  const { data, loading } = useApi<ReportSummary[]>(
    `/map/reports${buildQuery({
      lat: debouncedCenter.lat,
      lng: debouncedCenter.lng,
      radius_km: radius,
      food_category: food,
      city_id: cityId,
    })}`,
    { auth: "none" },
  );

  const reports = data ?? [];
  const selectedReport = useMemo(() => reports.find((report) => report.public_id === selected) ?? null, [reports, selected]);

  const provinces = useMemo(() => {
    const map = new Map<number, string>();
    (cities ?? []).forEach((city) => map.set(city.province_id, city.province_id.toString()));
    return map.size;
  }, [cities]);

  const points = useMemo(
    () =>
      reports.map((report) => ({
        id: report.public_id,
        lat: report.latitude,
        lng: report.longitude,
        title: report.title,
        subtitle: `${report.menu} · ${report.distance_km !== null ? `${faNum(report.distance_km)} کیلومتر` : ""}`,
        href: `/app/report?id=${report.public_id}`,
        kind: report.report_type,
      })),
    [reports],
  );

  function locate() {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage("مرورگر از موقعیت مکانی پشتیبانی نمی‌کند؛ شهر را انتخاب کنید.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter({ lat: position.coords.latitude, lng: position.coords.longitude });
        setCityId("");
      },
      () => setGeoMessage("اجازه موقعیت داده نشد؛ می‌توانید شهر را از فهرست انتخاب کنید."),
      { timeout: 8000 },
    );
  }

  function chooseCity(value: string) {
    setCityId(value);
    const city = cities?.find((item) => String(item.id) === value);
    if (city?.latitude && city?.longitude) {
      setCenter({ lat: city.latitude, lng: city.longitude });
    }
  }

  return (
    <div className="container-page pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">نقشه نذری‌ها</h1>
          <p className="mt-1 text-[11px] text-muted">
            {loading ? "در حال به‌روزرسانی…" : `${faNum(reports.length)} نذری فعال در شعاع ${faNum(radius)} کیلومتر`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/app" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
            نمای فهرست
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <ButtonLink href="/app/reports/new" size="sm">
            ثبت نذری
          </ButtonLink>
        </div>
      </div>

      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFood("")}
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
            onClick={() => setFood(food === value ? "" : value)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
              food === value ? "border-brand bg-brand text-white dark:text-[#06120f]" : "border-line bg-surface text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {geoMessage ? (
        <div className="mt-3">
          <Alert variant="warning">{geoMessage}</Alert>
        </div>
      ) : null}

      <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="relative h-[56vh] min-h-[380px] overflow-hidden rounded-3xl border border-line/80 bg-surface shadow-soft lg:h-[calc(100vh-220px)] lg:min-h-[560px]">
          <NazriMap
            points={points}
            lat={center.lat}
            lng={center.lng}
            zoom={12}
            selectedId={selected}
            onSelect={(point) => setSelected(point.id)}
            onMoveEnd={(bounds) => {
              setCenter({
                lat: (bounds.min_lat + bounds.max_lat) / 2,
                lng: (bounds.min_lng + bounds.max_lng) / 2,
              });
            }}
          />

          <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] flex flex-wrap items-center gap-2">
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-line/70 bg-surface/90 p-1.5 shadow-soft backdrop-blur-xl">
              <select
                value={cityId}
                onChange={(event) => chooseCity(event.target.value)}
                className="h-8 max-w-[170px] rounded-lg border-0 bg-transparent px-1 text-[11px] font-medium text-ink focus:ring-0"
                aria-label="شهر"
              >
                <option value="">همه شهرها</option>
                {cities?.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
              <span className="h-4 w-px bg-line" />
              <select
                value={radius}
                onChange={(event) => setRadius(Number(event.target.value))}
                className="h-8 rounded-lg border-0 bg-transparent px-1 text-[11px] font-medium text-ink focus:ring-0"
                aria-label="شعاع"
              >
                {[5, 10, 20, 40].map((value) => (
                  <option key={value} value={value}>
                    {value} کیلومتر
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={locate}
              className="pointer-events-auto inline-flex h-11 items-center gap-1.5 rounded-2xl border border-line/70 bg-surface/90 px-3 text-[11px] font-semibold text-ink shadow-soft backdrop-blur-xl"
            >
              <LocateFixed className="h-4 w-4 text-brand" />
              نزدیک من
            </button>
            <button
              type="button"
              onClick={() => setListVisible((value) => !value)}
              className="pointer-events-auto ml-auto inline-flex h-11 items-center gap-1.5 rounded-2xl border border-line/70 bg-surface/90 px-3 text-[11px] font-semibold text-ink shadow-soft backdrop-blur-xl lg:hidden"
            >
              <Layers className="h-4 w-4" />
              {listVisible ? "بستن فهرست" : "فهرست"}
            </button>
          </div>

          {!loading && reports.length === 0 ? (
            <div className="pointer-events-none absolute inset-0 z-[450] grid place-items-center bg-surface/40 p-6 backdrop-blur-[1px]">
              <div className="pointer-events-auto max-w-xs rounded-2xl border border-line bg-surface p-5 text-center shadow-soft">
                <SearchX className="mx-auto h-6 w-6 text-brand" />
                <p className="mt-2 text-sm font-bold">این محدوده خالی است</p>
                <p className="mt-1 text-[11px] leading-6 text-muted">نقشه را جابه‌جا کن یا شعاع بیشتری انتخاب کن.</p>
              </div>
            </div>
          ) : null}

          {selectedReport ? (
            <div className="absolute inset-x-3 bottom-3 z-[500]">
              <div className="rounded-2xl border border-line/70 bg-surface/95 p-3.5 shadow-lift backdrop-blur-xl">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold">{selectedReport.title}</p>
                    <p className="mt-1 line-clamp-1 text-[11px] text-muted">
                      {selectedReport.menu} · {selectedReport.city}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                      <Badge className="bg-brand/10 text-brand">{FOOD_LABELS[selectedReport.food_category]}</Badge>
                      <span className="inline-flex items-center gap-1">
                        <Navigation className="h-3 w-3" />
                        {selectedReport.distance_km !== null ? `${faNum(selectedReport.distance_km)} کیلومتر` : "—"}
                      </span>
                      <span>فعال تا {formatTime(selectedReport.ends_at)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted"
                    aria-label="بستن"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link
                    href={`/app/report?id=${selectedReport.public_id}`}
                    className="flex-1 rounded-xl bg-brand px-3 py-2 text-center text-[11px] font-bold text-white dark:text-[#06120f]"
                  >
                    جزئیات کامل
                  </Link>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedReport.latitude},${selectedReport.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-line px-3 py-2 text-[11px] font-semibold text-ink"
                  >
                    مسیریابی
                  </a>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <aside
          className={`${listVisible ? "block" : "hidden lg:block"} card max-h-[calc(100vh-220px)] overflow-hidden lg:sticky lg:top-[88px]`}
        >
          <div className="flex items-center justify-between border-b border-line/70 bg-surface-2/40 px-4 py-3">
            <p className="text-xs font-bold">نذری‌های این محدوده</p>
            <span className="text-[10px] text-muted">{provinces ? `${faNum(reports.length)} مورد` : ""}</span>
          </div>
          <div className="max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto p-3">
            {loading ? (
              [0, 1, 2, 3].map((key) => <div key={key} className="h-20 animate-pulse rounded-2xl bg-surface-2" />)
            ) : reports.length > 0 ? (
              reports.map((report) => (
                <button
                  key={report.public_id}
                  type="button"
                  onClick={() => setSelected(report.public_id)}
                  className={`w-full rounded-2xl border p-3 text-right transition ${
                    selected === report.public_id
                      ? "border-brand/40 bg-brand/5"
                      : "border-line/70 bg-surface hover:border-brand/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold">{report.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">{report.menu}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-2 px-2 py-1 text-[9px] font-semibold text-muted">
                      {report.distance_km !== null ? `${faNum(report.distance_km)} کیلومتر` : report.city}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-brand" />
                      {report.city ?? "—"}
                    </span>
                    <span>تا {formatTime(report.ends_at)}</span>
                  </div>
                </button>
              ))
            ) : (
              <p className="px-3 py-8 text-center text-[11px] text-muted">در این محدوده نذری فعالی نیست.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
