"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, Map, Package, Plus, RefreshCw, Save, Settings2, ToggleLeft, ToggleRight } from "lucide-react";
import { adminApi, useAdminApi, type AdminSetting } from "@/lib/admin";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, Panel, Pill } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Alert } from "@/components/ui/alert";
import { Markdown } from "@/components/shared/markdown";

type Tab = "general" | "legal" | "geo" | "products";

interface GeoProvince {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: number;
  cities_count: number;
}

interface GeoCity {
  id: number;
  province_id: number;
  province_name: string;
  name: string;
  slug: string;
  latitude: string | null;
  longitude: string | null;
  is_active: number;
}

interface PaymentStatus {
  myket: { enabled: boolean; configured: boolean; ready: boolean; products: number; missing: string[] };
  bazaar: { enabled: boolean; configured: boolean; ready: boolean; products: number; missing: string[] };
}

interface Product {
  id: number;
  store: "myket" | "bazaar";
  product_id: string;
  title: string;
  amount_toman: number;
  is_active: number;
  sort_order: number;
}

const booleanKeys = ["ads_enabled", "public_stats", "public_donation_sum", "moderation_enabled"];

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<Tab>("general");
  const { data: settingsData, loading, reload } = useAdminApi<{ settings: AdminSetting[] }>("/admin/settings");
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [legalType, setLegalType] = useState<"terms" | "privacy">("terms");
  const { data: legal, reload: reloadLegal } = useAdminApi<{ version: string; title: string; body_md: string }>(
    tab === "legal" ? `/admin/legal/${legalType}` : null,
  );
  const [legalTitle, setLegalTitle] = useState("");
  const [legalBody, setLegalBody] = useState("");
  const [legalPreview, setLegalPreview] = useState(false);

  const { data: provinces, reload: reloadProvinces } = useAdminApi<GeoProvince[]>(tab === "geo" ? "/admin/geo/provinces" : null);
  const { data: cities, reload: reloadCities } = useAdminApi<GeoCity[]>(tab === "geo" ? "/admin/geo/cities" : null);
  const [geoModal, setGeoModal] = useState<"province" | "city" | null>(null);
  const [provinceForm, setProvinceForm] = useState({ name: "", slug: "" });
  const [cityForm, setCityForm] = useState({ province_id: "", name: "", slug: "", latitude: "", longitude: "" });

  const { data: products, reload: reloadProducts } = useAdminApi<Product[]>(tab === "products" ? "/admin/donation-products" : null);
  const { data: paymentStatus, reload: reloadPaymentStatus } = useAdminApi<PaymentStatus>(tab === "products" ? "/admin/payments/status" : null);
  const [productModal, setProductModal] = useState<Product | null | undefined>(undefined);
  const [productForm, setProductForm] = useState({ store: "myket", product_id: "", title: "", amount_toman: "", sort_order: "0" });

  useEffect(() => {
    if (!settingsData) return;
    const map: Record<string, string> = {};
    settingsData.settings.forEach((item) => {
      map[item.key] = item.value;
    });
    setValues(map);
  }, [settingsData]);

  useEffect(() => {
    if (!legal) return;
    setLegalTitle(legal.title);
    setLegalBody(legal.body_md);
  }, [legal]);

  const groupedSettings = useMemo(() => settingsData?.settings ?? [], [settingsData]);

  function field(key: string) {
    return values[key] ?? groupedSettings.find((item) => item.key === key)?.value ?? "";
  }

  function setField(key: string, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  async function saveGeneral() {
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      const payload: Record<string, unknown> = {};
      for (const key of [
        "brand_name",
        "brand_tagline",
        "support_email",
        "myket_download_url",
        "reports_per_day",
        "report_max_days_ahead",
        "report_max_duration_days",
        "map_default_lat",
        "map_default_lng",
        "map_default_zoom",
        ...booleanKeys,
      ]) {
        payload[key] = booleanKeys.includes(key) ? field(key) === "true" : field(key);
      }
      await adminApi("/admin/settings", { method: "PATCH", body: { settings: payload } });
      setSuccess("تنظیمات ذخیره شد و در Audit Log ثبت شد.");
      reload();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "ذخیره تنظیمات انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function saveLegal() {
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      await adminApi(`/admin/legal/${legalType}`, { method: "PUT", body: { title: legalTitle, body_md: legalBody } });
      setSuccess("نسخه جدید متن منتشر شد. کاربران جدید همین نسخه را می‌پذیرند.");
      reloadLegal();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "ذخیره متن انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleGeo(kind: "province" | "city", id: number, active: boolean) {
    await adminApi(`/admin/geo/${kind === "province" ? "provinces" : "cities"}/${id}`, { method: "PATCH", body: { is_active: !active } });
    if (kind === "province") reloadProvinces();
    else reloadCities();
  }

  async function addProvince() {
    setSaving(true);
    try {
      await adminApi("/admin/geo/provinces", {
        method: "POST",
        body: { name: provinceForm.name, slug: provinceForm.slug || undefined },
      });
      setGeoModal(null);
      setProvinceForm({ name: "", slug: "" });
      reloadProvinces();
    } finally {
      setSaving(false);
    }
  }

  async function addCity() {
    setSaving(true);
    try {
      await adminApi("/admin/geo/cities", {
        method: "POST",
        body: {
          province_id: Number(cityForm.province_id),
          name: cityForm.name,
          slug: cityForm.slug || undefined,
          latitude: cityForm.latitude || null,
          longitude: cityForm.longitude || null,
        },
      });
      setGeoModal(null);
      setCityForm({ province_id: "", name: "", slug: "", latitude: "", longitude: "" });
      reloadCities();
    } finally {
      setSaving(false);
    }
  }

  function openProduct(product?: Product) {
    setProductModal(product ?? null);
    setProductForm(
      product
        ? { store: product.store, product_id: product.product_id, title: product.title, amount_toman: String(product.amount_toman), sort_order: String(product.sort_order) }
        : { store: "myket", product_id: "", title: "", amount_toman: "", sort_order: "0" },
    );
  }

  async function saveProduct() {
    setSaving(true);
    try {
      const body = {
        store: productForm.store,
        product_id: productForm.product_id.trim(),
        title: productForm.title.trim(),
        amount_toman: Number(productForm.amount_toman),
        sort_order: Number(productForm.sort_order),
      };
      if (productModal) {
        await adminApi(`/admin/donation-products/${productModal.id}`, { method: "PATCH", body });
      } else {
        await adminApi("/admin/donation-products", { method: "POST", body });
      }
      setProductModal(undefined);
      reloadProducts();
    } finally {
      setSaving(false);
    }
  }

  async function disableProduct(product: Product) {
    await adminApi(`/admin/donation-products/${product.id}`, { method: "DELETE" });
    reloadProducts();
  }

  const tabs: { key: Tab; label: string; icon: typeof Settings2 }[] = [
    { key: "general", label: "عمومی", icon: Settings2 },
    { key: "legal", label: "قوانین و حریم خصوصی", icon: FileText },
    { key: "geo", label: "استان و شهر", icon: Map },
    { key: "products", label: "محصولات حمایت", icon: Package },
  ];

  const booleanField = (key: string, label: string, hint?: string) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line/70 px-3.5 py-3">
      <span>
        <span className="block text-[11px] font-semibold">{label}</span>
        {hint ? <span className="mt-0.5 block text-[9px] text-muted">{hint}</span> : null}
      </span>
      <button
        type="button"
        onClick={() => setField(key, field(key) === "true" ? "false" : "true")}
        className={field(key) === "true" ? "text-brand" : "text-muted"}
        aria-pressed={field(key) === "true"}
      >
        {field(key) === "true" ? <ToggleRight className="h-7 w-7" /> : <ToggleLeft className="h-7 w-7" />}
      </button>
    </label>
  );

  return (
    <AdminPage
      title="تنظیمات"
      description="پیکربندی عمومی، متون قانونی، جغرافیا و محصولات حمایت. تغییرات در Audit Log ثبت می‌شوند."
      actions={
        <button type="button" onClick={() => { reload(); reloadLegal(); reloadProvinces(); reloadCities(); reloadProducts(); }} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
          <RefreshCw className="h-3.5 w-3.5" />
          به‌روزرسانی
        </button>
      }
    >
      {success ? <Alert variant="success">{success}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}

      <div className="flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[10px] font-semibold transition ${tab === item.key ? "bg-brand text-white dark:text-[#06120f]" : "text-muted"}`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "general" ? (
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
          <Panel title="هویت و تنظیمات عمومی">
            {loading ? (
              <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />
            ) : (
              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="نام محصول">
                    <Input value={field("brand_name")} onChange={(event) => setField("brand_name", event.target.value)} />
                  </Field>
                  <Field label="شعار">
                    <Input value={field("brand_tagline")} onChange={(event) => setField("brand_tagline", event.target.value)} />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="ایمیل پشتیبانی">
                    <Input value={field("support_email")} onChange={(event) => setField("support_email", event.target.value)} dir="ltr" />
                  </Field>
                  <Field label="لینک دریافت اپ (مایکت)">
                    <Input value={field("myket_download_url")} onChange={(event) => setField("myket_download_url", event.target.value)} dir="ltr" />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="سقف گزارش روزانه" hint="۱ تا ۵۰">
                    <Input value={field("reports_per_day")} onChange={(event) => setField("reports_per_day", event.target.value)} inputMode="numeric" />
                  </Field>
                  <Field label="بیشترین روزهای آینده" hint="۱ تا ۹۰">
                    <Input value={field("report_max_days_ahead")} onChange={(event) => setField("report_max_days_ahead", event.target.value)} inputMode="numeric" />
                  </Field>
                  <Field label="حداکثر مدت فعالیت" hint="۱ تا ۶۰ روز">
                    <Input value={field("report_max_duration_days")} onChange={(event) => setField("report_max_duration_days", event.target.value)} inputMode="numeric" />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="عرض پیش‌فرض نقشه">
                    <Input value={field("map_default_lat")} onChange={(event) => setField("map_default_lat", event.target.value)} dir="ltr" />
                  </Field>
                  <Field label="طول پیش‌فرض نقشه">
                    <Input value={field("map_default_lng")} onChange={(event) => setField("map_default_lng", event.target.value)} dir="ltr" />
                  </Field>
                  <Field label="زوم پیش‌فرض">
                    <Input value={field("map_default_zoom")} onChange={(event) => setField("map_default_zoom", event.target.value)} inputMode="numeric" />
                  </Field>
                </div>
                <Button onClick={saveGeneral} loading={saving} className="mt-1 w-fit">
                  <Save className="h-3.5 w-3.5" />
                  ذخیره تنظیمات
                </Button>
              </div>
            )}
          </Panel>

          <div className="space-y-4">
            <Panel title="قابلیت‌ها">
              <div className="grid gap-2">
                {booleanField("ads_enabled", "نمایش تبلیغات", "بنرهای مدیریت‌شده")}
                {booleanField("public_stats", "آمار عمومی", "نمایش آمار در لندینگ")}
                {booleanField("public_donation_sum", "مجموع حمایت عمومی", "فقط مبالغی که حامی اجازه داده")}
                {booleanField("moderation_enabled", "فیلترینگ محتوا", "بررسی خودکار متن‌های عمومی")}
              </div>
            </Panel>
            <Panel title="وضعیت تنظیمات">
              <div className="space-y-1.5 text-[10px]">
                {groupedSettings.map((item) => (
                  <div key={item.key} className="flex items-center justify-between rounded-lg bg-surface-2/40 px-2.5 py-1.5">
                    <span className="font-mono text-[9px] text-muted">{item.key}</span>
                    <span className="max-w-[180px] truncate">{item.value}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      ) : null}

      {tab === "legal" ? (
        <div className="grid gap-4 xl:grid-cols-[1fr_1fr] xl:items-start">
          <Panel
            title="ویرایش متن"
            description={legal ? `نسخه فعلی ${legal.version}` : ""}
            actions={
              <div className="flex gap-1">
                {(["terms", "privacy"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setLegalType(type)}
                    className={`rounded-lg px-2 py-1 text-[9px] font-bold ${legalType === type ? "bg-brand text-white dark:text-[#06120f]" : "border border-line text-muted"}`}
                  >
                    {type === "terms" ? "قوانین" : "حریم خصوصی"}
                  </button>
                ))}
              </div>
            }
          >
            <div className="grid gap-3">
              <Field label="عنوان">
                <Input value={legalTitle} onChange={(event) => setLegalTitle(event.target.value)} />
              </Field>
              <Field label="متن Markdown" hint="حداقل ۱۰۰ کاراکتر · نسخه جدید با هر ذخیره">
                <Textarea value={legalBody} onChange={(event) => setLegalBody(event.target.value)} rows={18} className="font-mono text-[10px]" dir="rtl" />
              </Field>
              <div className="flex gap-2">
                <Button onClick={saveLegal} loading={saving}>
                  <Save className="h-3.5 w-3.5" />
                  انتشار نسخه جدید
                </Button>
                <Button variant="outline" onClick={() => setLegalPreview((value) => !value)}>
                  {legalPreview ? "بستن پیش‌نمایش" : "پیش‌نمایش"}
                </Button>
              </div>
            </div>
          </Panel>
          <Panel title="پیش‌نمایش">
            <div className="max-h-[620px] overflow-y-auto rounded-xl border border-line/60 p-4">
              {legalPreview ? <Markdown content={legalBody} /> : <p className="text-[10px] text-muted">برای دیدن پیش‌نمایش دکمه را بزنید.</p>}
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "geo" ? (
        <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
          <Panel
            title="استان‌ها"
            description={`${faNum((provinces ?? []).length)} استان`}
            actions={<Button size="sm" variant="outline" onClick={() => setGeoModal("province")}><Plus className="h-3 w-3" /> استان</Button>}
          >
            <div className="max-h-[560px] space-y-1.5 overflow-y-auto">
              {(provinces ?? []).map((province) => (
                <div key={province.id} className="flex items-center justify-between rounded-xl border border-line/50 px-3 py-2">
                  <div>
                    <p className="text-[11px] font-medium">{province.name}</p>
                    <p className="mt-0.5 text-[8px] text-muted">{province.slug} · {faNum(province.cities_count)} شهر</p>
                  </div>
                  <button type="button" onClick={() => toggleGeo("province", province.id, Boolean(province.is_active))}>
                    <Pill value={province.is_active ? "active" : "expired"} />
                  </button>
                </div>
              ))}
            </div>
          </Panel>
          <Panel
            title="شهرها"
            description={`${faNum((cities ?? []).length)} شهر`}
            actions={<Button size="sm" variant="outline" onClick={() => setGeoModal("city")}><Plus className="h-3 w-3" /> شهر</Button>}
          >
            <div className="max-h-[560px] space-y-1.5 overflow-y-auto">
              {(cities ?? []).map((city) => (
                <div key={city.id} className="flex items-center justify-between rounded-xl border border-line/50 px-3 py-2">
                  <div>
                    <p className="text-[11px] font-medium">{city.name}</p>
                    <p className="mt-0.5 text-[8px] text-muted">{city.province_name} · {city.latitude ?? "—"}، {city.longitude ?? "—"}</p>
                  </div>
                  <button type="button" onClick={() => toggleGeo("city", city.id, Boolean(city.is_active))}>
                    <Pill value={city.is_active ? "active" : "expired"} />
                  </button>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "products" ? (
        <div className="space-y-4">
          <Panel title="آمادگی پرداخت" description="وضعیت واقعی پیکربندی و محصولات هر فروشگاه">
            <div className="grid gap-3 sm:grid-cols-2">
              {(["myket", "bazaar"] as const).map((key) => {
                const item = paymentStatus?.[key];
                return (
                  <div key={key} className="rounded-2xl border border-line/60 p-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[12px] font-bold">{key === "myket" ? "مایکت" : "بازار"}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${item?.ready ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"}`}>
                        {item?.ready ? "آماده" : "ناقص"}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1 text-[10px] text-muted">
                      <p>فعال‌سازی: {item?.enabled ? "بله" : "خیر"}</p>
                      <p>پیکربندی کلید/OAuth: {item?.configured ? "بله" : "خیر"}</p>
                      <p>محصولات فعال: {faNum(item?.products ?? 0)}</p>
                    </div>
                    {!item?.ready && item?.missing?.length ? (
                      <p className="mt-2 rounded-lg bg-surface-2/60 px-2 py-1.5 font-mono text-[8px] text-muted" dir="ltr">
                        {item.missing.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={reloadPaymentStatus} className="mt-3 text-[9px] font-bold text-brand">
              بررسی مجدد وضعیت
            </button>
          </Panel>

        <Panel
          title="محصولات حمایت"
          description="شناسه محصول باید دقیقاً با شناسه ساخته‌شده در کنسول فروشگاه یکی باشد."
          actions={<Button size="sm" variant="outline" onClick={() => openProduct()}><Plus className="h-3 w-3" /> محصول</Button>}
        >
          <div className="space-y-2">
            {(products ?? []).map((product) => (
              <div key={product.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/50 px-3 py-2.5">
                <div>
                  <p className="text-[11px] font-bold">
                    <span className={`mr-1 rounded-full px-2 py-0.5 text-[8px] ${product.store === "bazaar" ? "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"}`}>
                      {product.store === "bazaar" ? "بازار" : "مایکت"}
                    </span>
                    {product.title} · {faNum(product.amount_toman)} تومان
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] text-muted">{product.product_id}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Pill value={product.is_active ? "active" : "expired"} />
                  <button type="button" onClick={() => openProduct(product)} className="rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted">ویرایش</button>
                  {product.is_active ? (
                    <button type="button" onClick={() => disableProduct(product)} className="text-[9px] font-semibold text-rose-600">غیرفعال</button>
                  ) : null}
                </div>
              </div>
            ))}
            {(products ?? []).length === 0 ? (
              <p className="py-8 text-center text-[10px] text-muted">محصولی ثبت نشده. بدون محصول فعال، صفحه حمایت بسته‌های مبلغ را نشان نمی‌دهد.</p>
            ) : null}
          </div>
        </Panel>
        </div>
      ) : null}

      <Modal
        open={geoModal !== null}
        onClose={() => setGeoModal(null)}
        title={geoModal === "province" ? "افزودن استان" : "افزودن شهر"}
        footer={
          <>
            <Button variant="outline" onClick={() => setGeoModal(null)}>انصراف</Button>
            <Button onClick={geoModal === "province" ? addProvince : addCity} loading={saving}>ذخیره</Button>
          </>
        }
      >
        {geoModal === "province" ? (
          <div className="grid gap-3">
            <Field label="نام استان" required><Input value={provinceForm.name} onChange={(event) => setProvinceForm({ ...provinceForm, name: event.target.value })} /></Field>
            <Field label="slug (اختیاری)"><Input value={provinceForm.slug} onChange={(event) => setProvinceForm({ ...provinceForm, slug: event.target.value })} dir="ltr" /></Field>
          </div>
        ) : (
          <div className="grid gap-3">
            <Field label="استان" required>
              <Select value={cityForm.province_id} onChange={(event) => setCityForm({ ...cityForm, province_id: event.target.value })}>
                <option value="">انتخاب</option>
                {(provinces ?? []).map((province) => <option key={province.id} value={province.id}>{province.name}</option>)}
              </Select>
            </Field>
            <Field label="نام شهر" required><Input value={cityForm.name} onChange={(event) => setCityForm({ ...cityForm, name: event.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="عرض جغرافیایی"><Input value={cityForm.latitude} onChange={(event) => setCityForm({ ...cityForm, latitude: event.target.value })} dir="ltr" /></Field>
              <Field label="طول جغرافیایی"><Input value={cityForm.longitude} onChange={(event) => setCityForm({ ...cityForm, longitude: event.target.value })} dir="ltr" /></Field>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={productModal !== undefined}
        onClose={() => setProductModal(undefined)}
        title={productModal ? "ویرایش محصول" : "محصول جدید"}
        description="شناسه محصول باید در کنسول مایکت وجود داشته باشد."
        footer={
          <>
            <Button variant="outline" onClick={() => setProductModal(undefined)}>انصراف</Button>
            <Button onClick={saveProduct} loading={saving}>ذخیره</Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="فروشگاه" required>
            <Select value={productForm.store} onChange={(event) => setProductForm({ ...productForm, store: event.target.value })}>
              <option value="myket">مایکت</option>
              <option value="bazaar">بازار</option>
            </Select>
          </Field>
          <Field label="شناسه محصول" required><Input value={productForm.product_id} onChange={(event) => setProductForm({ ...productForm, product_id: event.target.value })} dir="ltr" placeholder="nazriyab_support_10000" /></Field>
          <Field label="عنوان" required><Input value={productForm.title} onChange={(event) => setProductForm({ ...productForm, title: event.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="مبلغ (تومان)" required><Input value={productForm.amount_toman} onChange={(event) => setProductForm({ ...productForm, amount_toman: event.target.value })} inputMode="numeric" /></Field>
            <Field label="ترتیب"><Input value={productForm.sort_order} onChange={(event) => setProductForm({ ...productForm, sort_order: event.target.value })} inputMode="numeric" /></Field>
          </div>
        </div>
      </Modal>
    </AdminPage>
  );
}
