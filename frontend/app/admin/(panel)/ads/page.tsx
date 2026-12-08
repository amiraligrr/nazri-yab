"use client";

import { useState } from "react";
import { BarChart3, ImagePlus, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { adminApi, useAdminApi, type AdminAd } from "@/lib/admin";
import { faNum, formatJalali } from "@/lib/utils";
import { PLACEMENT_LABELS } from "@/lib/labels";
import { AuthImage } from "@/components/admin/auth-image";
import { AdminPage, Panel, Pill } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

interface AdForm {
  title: string;
  target_url: string;
  placement: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}

const emptyForm: AdForm = {
  title: "",
  target_url: "",
  placement: "landing",
  starts_at: "",
  ends_at: "",
  is_active: true,
};

export default function AdminAdsPage() {
  const { data: ads, loading, error, reload } = useAdminApi<AdminAd[]>("/admin/ads");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAd | null>(null);
  const [form, setForm] = useState<AdForm>(emptyForm);
  const [image, setImage] = useState<File | null>(null);
  const [working, setWorking] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [statsAd, setStatsAd] = useState<AdminAd | null>(null);
  const [stats, setStats] = useState<{ series: { day: string; impressions: number; clicks: number }[]; ctr: number } | null>(null);
  const [deleting, setDeleting] = useState<AdminAd | null>(null);

  function openCreate() {
    setForm({ ...emptyForm, starts_at: new Date().toISOString().slice(0, 16).replace("T", " "), ends_at: "" });
    setImage(null);
    setFormError(null);
    setCreateOpen(true);
  }

  function openEdit(ad: AdminAd) {
    setForm({
      title: ad.title,
      target_url: ad.target_url ?? "",
      placement: ad.placement,
      starts_at: ad.starts_at.slice(0, 16).replace("T", " "),
      ends_at: ad.ends_at.slice(0, 16).replace("T", " "),
      is_active: ad.is_active,
    });
    setImage(null);
    setFormError(null);
    setEditing(ad);
  }

  async function create() {
    setWorking(true);
    setFormError(null);
    try {
      const body = new FormData();
      body.append("title", form.title);
      body.append("target_url", form.target_url);
      body.append("placement", form.placement);
      body.append("starts_at", form.starts_at);
      body.append("ends_at", form.ends_at);
      if (image) body.append("image", image);
      await adminApi("/admin/ads", { method: "POST", body });
      setSuccess("بنر ایجاد شد.");
      setCreateOpen(false);
      reload();
    } catch (exception) {
      setFormError(exception instanceof Error ? exception.message : "ایجاد بنر انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  async function saveEdit() {
    if (!editing) return;
    setWorking(true);
    setFormError(null);
    try {
      await adminApi(`/admin/ads/${editing.id}`, {
        method: "PATCH",
        body: {
          title: form.title,
          target_url: form.target_url || null,
          placement: form.placement,
          starts_at: form.starts_at,
          ends_at: form.ends_at,
          is_active: form.is_active,
        },
      });
      if (image) {
        const body = new FormData();
        body.append("image", image);
        await adminApi(`/admin/ads/${editing.id}/image`, { method: "POST", body });
      }
      setSuccess("بنر به‌روزرسانی شد.");
      setEditing(null);
      setImage(null);
      reload();
    } catch (exception) {
      setFormError(exception instanceof Error ? exception.message : "ذخیره انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  async function toggle(ad: AdminAd) {
    await adminApi(`/admin/ads/${ad.id}`, { method: "PATCH", body: { is_active: !ad.is_active } });
    reload();
  }

  async function openStats(ad: AdminAd) {
    setStatsAd(ad);
    setStats(null);
    const response = await adminApi<{ series: { day: string; impressions: number; clicks: number }[]; ctr: number }>(`/admin/ads/${ad.id}/stats`);
    setStats(response);
  }

  async function remove() {
    if (!deleting) return;
    setWorking(true);
    try {
      await adminApi(`/admin/ads/${deleting.id}`, { method: "DELETE" });
      setSuccess("بنر حذف شد.");
      setDeleting(null);
      reload();
    } finally {
      setWorking(false);
    }
  }

  const formFields = (
    <div className="grid gap-3">
      <Field label="عنوان" required>
        <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={100} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="جایگاه" required>
          <Select value={form.placement} onChange={(event) => setForm({ ...form, placement: event.target.value })}>
            {Object.entries(PLACEMENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="لینک مقصد">
          <Input value={form.target_url} onChange={(event) => setForm({ ...form, target_url: event.target.value })} dir="ltr" placeholder="https://" />
        </Field>
        <Field label="شروع نمایش" required hint="YYYY-MM-DD HH:mm">
          <Input value={form.starts_at} onChange={(event) => setForm({ ...form, starts_at: event.target.value })} dir="ltr" />
        </Field>
        <Field label="پایان نمایش" required hint="YYYY-MM-DD HH:mm">
          <Input value={form.ends_at} onChange={(event) => setForm({ ...form, ends_at: event.target.value })} dir="ltr" />
        </Field>
      </div>
      <Field label="تصویر بنر" hint="JPG/PNG/WEBP · پیشنهاد ۱۶۰۰×۶۰۰">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface-2/30 py-6 text-[11px] text-muted">
          <ImagePlus className="h-4 w-4" />
          {image ? image.name : "انتخاب تصویر"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => setImage(event.target.files?.[0] ?? null)} />
        </label>
      </Field>
      <label className="flex items-center gap-2 text-[11px]">
        <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="h-4 w-4 accent-[rgb(var(--brand))]" />
        فعال باشد
      </label>
    </div>
  );

  return (
    <AdminPage
      title="مدیریت تبلیغات"
      description="بنرهای مدیریت‌شده؛ نمایش فقط در بازه فعال و بدون پوشاندن اطلاعات ضروری نقشه."
      actions={
        <>
          <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-[10px] font-semibold text-muted">
            <RefreshCw className="h-3.5 w-3.5" />
            به‌روزرسانی
          </button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            بنر جدید
          </Button>
        </>
      }
    >
      {success ? <Alert variant="success">{success}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => <div key={key} className="h-64 animate-pulse rounded-2xl bg-surface-2" />)}
        </div>
      ) : (ads ?? []).length === 0 ? (
        <Panel>
          <div className="py-10 text-center">
            <p className="text-[11px] text-muted">هنوز بنری ثبت نشده است.</p>
            <Button size="sm" className="mt-3" onClick={openCreate}>ایجاد اولین بنر</Button>
          </div>
        </Panel>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(ads ?? []).map((ad) => (
            <Panel key={ad.id} bodyClassName="p-3">
              <div className="relative aspect-[16/6] overflow-hidden rounded-xl border border-line/60">
                <AuthImage src={`${API_BASE}/admin/ads/${ad.id}/image`} alt={ad.title} className="h-full w-full object-cover" />
                <span className="absolute right-2 top-2 rounded-full bg-black/45 px-2 py-0.5 text-[8px] text-white backdrop-blur">
                  {PLACEMENT_LABELS[ad.placement] ?? ad.placement}
                </span>
              </div>
              <div className="mt-3 flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12px] font-bold">{ad.title}</p>
                  <p className="mt-0.5 text-[8px] text-muted">{formatJalali(ad.starts_at)} تا {formatJalali(ad.ends_at)}</p>
                </div>
                <span className={ad.is_active ? "text-[9px] font-bold text-emerald-600" : "text-[9px] text-muted"}>
                  {ad.is_active ? "فعال" : "غیرفعال"}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[9px]">
                <div className="rounded-lg bg-surface-2/40 py-1.5"><p className="text-muted">نمایش</p><p className="font-bold">{faNum(ad.impressions)}</p></div>
                <div className="rounded-lg bg-surface-2/40 py-1.5"><p className="text-muted">کلیک</p><p className="font-bold">{faNum(ad.clicks)}</p></div>
                <div className="rounded-lg bg-surface-2/40 py-1.5"><p className="text-muted">CTR</p><p className="font-bold">{ad.impressions ? `${((ad.clicks / ad.impressions) * 100).toFixed(1)}%` : "—"}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => openEdit(ad)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted">
                  <Pencil className="h-3 w-3" /> ویرایش
                </button>
                <button type="button" onClick={() => openStats(ad)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted">
                  <BarChart3 className="h-3 w-3" /> آمار
                </button>
                <button type="button" onClick={() => toggle(ad)} className="rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted">
                  {ad.is_active ? "غیرفعال" : "فعال"}
                </button>
                <button type="button" onClick={() => setDeleting(ad)} className="ml-auto text-rose-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </Panel>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="بنر جدید"
        description="تصویر و بازه نمایش الزامی است."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>انصراف</Button>
            <Button onClick={create} loading={working} disabled={!image}>ایجاد</Button>
          </>
        }
      >
        {formFields}
        {formError ? <Alert variant="error" className="mt-3">{formError}</Alert> : null}
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="ویرایش بنر"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>انصراف</Button>
            <Button onClick={saveEdit} loading={working}>ذخیره</Button>
          </>
        }
      >
        {formFields}
        {formError ? <Alert variant="error" className="mt-3">{formError}</Alert> : null}
      </Modal>

      <Modal
        open={statsAd !== null}
        onClose={() => setStatsAd(null)}
        title={`آمار ${statsAd?.title ?? ""}`}
        description="داده‌های واقعی رویدادهای ثبت‌شده"
        size="lg"
      >
        {!stats ? (
          <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />
        ) : (
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Pill value={statsAd?.is_active ? "active" : "expired"} />
              <span className="text-[10px] text-muted">CTR: {stats.ctr}%</span>
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {stats.series.map((item) => (
                <div key={item.day} className="flex items-center justify-between rounded-lg bg-surface-2/40 px-3 py-1.5 text-[10px]">
                  <span className="text-muted">{item.day}</span>
                  <span>{faNum(item.impressions)} نمایش · {faNum(item.clicks)} کلیک</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="حذف بنر"
        description="بنر از چرخه نمایش خارج می‌شود. داده آماری آن حفظ می‌شود."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>انصراف</Button>
            <Button variant="danger" onClick={remove} loading={working}>حذف</Button>
          </>
        }
      >
        <p className="text-[11px]">آیا از حذف «{deleting?.title}» مطمئن هستی؟</p>
      </Modal>
    </AdminPage>
  );
}
