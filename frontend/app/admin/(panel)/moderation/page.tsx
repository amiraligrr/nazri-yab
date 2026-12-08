"use client";

import { useState } from "react";
import Link from "next/link";
import { FlaskConical, Pencil, Plus, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { adminApi, useAdminApi, useAdminPage, type AdminModerationRule } from "@/lib/admin";
import { faNum, formatJalali } from "@/lib/utils";
import { AdminPage, EmptyTable, Panel, Pagination as Pager, Pill, TableWrap, Td, Th, Tr } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";

type Tab = "rules" | "flagged" | "logs" | "test";

interface FlaggedRow {
  id: number;
  public_id: string;
  title: string;
  status: string;
  moderation_summary: string | null;
  created_at: string;
  city_name: string;
  first_name: string;
  last_name: string;
}

interface LogRow {
  id: number;
  user_id: number | null;
  admin_id: number | null;
  channel: string;
  field: string;
  original_text: string;
  matched_rules: string | null;
  action: string;
  created_at: string;
}

interface RuleForm {
  type: string;
  term: string;
  severity: string;
  category: string;
  note: string;
  is_active: boolean;
}

const emptyRule: RuleForm = { type: "word", term: "", severity: "block", category: "abuse", note: "", is_active: true };

export default function AdminModerationPage() {
  const [tab, setTab] = useState<Tab>("rules");
  const [ruleModal, setRuleModal] = useState<{ rule?: AdminModerationRule } | null>(null);
  const [form, setForm] = useState<RuleForm>(emptyRule);
  const [working, setWorking] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminModerationRule | null>(null);
  const [testText, setTestText] = useState("");
  const [testResult, setTestResult] = useState<{ action: string; normalized: string; matches: { severity: string; category: string }[] } | null>(null);
  const [testing, setTesting] = useState(false);
  const [rulePage, setRulePage] = useState(1);

  const { page: rulesPage, loading: rulesLoading, reload: reloadRules } = useAdminPage<AdminModerationRule>(
    tab === "rules" ? `/admin/moderation/rules?page=${rulePage}&per_page=100` : null,
  );
  const { data: flagged, reload: reloadFlagged } = useAdminApi<FlaggedRow[]>(tab === "flagged" ? "/admin/moderation/flagged" : null);
  const { data: logs, reload: reloadLogs } = useAdminApi<LogRow[]>(tab === "logs" ? "/admin/moderation/logs?per_page=50" : null);

  const rules = rulesPage?.items ?? [];
  const rulesMeta = rulesPage?.meta?.pagination;

  function openCreate() {
    setForm(emptyRule);
    setFormError(null);
    setRuleModal({});
  }

  function openEdit(rule: AdminModerationRule) {
    setForm({
      type: rule.type,
      term: rule.term,
      severity: rule.severity,
      category: rule.category,
      note: rule.note ?? "",
      is_active: Boolean(rule.is_active),
    });
    setFormError(null);
    setRuleModal({ rule });
  }

  async function saveRule() {
    setWorking(true);
    setFormError(null);
    try {
      const body = {
        type: form.type,
        term: form.term.trim(),
        severity: form.severity,
        category: form.category.trim(),
        note: form.note.trim() || null,
        is_active: form.is_active,
      };
      if (ruleModal?.rule) {
        await adminApi(`/admin/moderation/rules/${ruleModal.rule.id}`, { method: "PATCH", body });
      } else {
        await adminApi("/admin/moderation/rules", { method: "POST", body });
      }
      setSuccess(ruleModal?.rule ? "قاعده به‌روزرسانی شد." : "قاعده اضافه شد.");
      setRuleModal(null);
      reloadRules();
    } catch (exception) {
      setFormError(exception instanceof Error ? exception.message : "ذخیره انجام نشد.");
    } finally {
      setWorking(false);
    }
  }

  async function deleteRule() {
    if (!deleting) return;
    setWorking(true);
    try {
      await adminApi(`/admin/moderation/rules/${deleting.id}`, { method: "DELETE" });
      setSuccess("قاعده حذف شد.");
      setDeleting(null);
      reloadRules();
    } finally {
      setWorking(false);
    }
  }

  async function test() {
    setTesting(true);
    setTestResult(null);
    try {
      const response = await adminApi<{ action: string; normalized: string; matches: { severity: string; category: string }[] }>("/admin/moderation/test", {
        method: "POST",
        body: { text: testText },
      });
      setTestResult(response);
    } finally {
      setTesting(false);
    }
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "rules", label: "قواعد" },
    { key: "flagged", label: "موارد مشکوک" },
    { key: "logs", label: "لاگ‌ها" },
    { key: "test", label: "آزمایش متن" },
  ];

  return (
    <AdminPage
      title="فیلترینگ محتوا"
      description="قواعد در دیتابیس مدیریت می‌شوند؛ تطبیق فارسی با نرمال‌سازی حروف، نیم‌فاصله و تکرار حروف انجام می‌شود."
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          قاعده جدید
        </Button>
      }
    >
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-xl px-3 py-2 text-[10px] font-semibold transition ${tab === item.key ? "bg-brand text-white dark:text-[#06120f]" : "text-muted"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "rules" ? (
        <Panel bodyClassName="p-3">
          <TableWrap>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <Th>عبارت</Th>
                  <Th>نوع</Th>
                  <Th>شدت</Th>
                  <Th>دسته</Th>
                  <Th>فعال</Th>
                  <Th>به‌روزرسانی</Th>
                  <Th> </Th>
                </tr>
              </thead>
              <tbody>
                {rulesLoading ? (
                  <tr><td colSpan={7} className="py-10 text-center text-[11px] text-muted">در حال دریافت…</td></tr>
                ) : rules.length === 0 ? (
                  <EmptyTable message="قاعده‌ای ثبت نشده." colSpan={7} />
                ) : (
                  rules.map((rule) => (
                    <Tr key={rule.id}>
                      <Td className="font-mono text-[10px]">{rule.term}</Td>
                      <Td className="text-[10px]">{rule.type}</Td>
                      <Td>
                        <span className={rule.severity === "block" ? "text-rose-600" : "text-amber-600"}>
                          {rule.severity === "block" ? "مسدود" : "بررسی"}
                        </span>
                      </Td>
                      <Td className="text-[10px] text-muted">{rule.category}</Td>
                      <Td>{rule.is_active ? <Pill value="active" /> : <Pill value="expired" />}</Td>
                      <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(rule.updated_at)}</Td>
                      <Td>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => openEdit(rule)} className="rounded-lg border border-line p-1.5 text-muted hover:text-brand">
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button type="button" onClick={() => setDeleting(rule)} className="rounded-lg border border-line p-1.5 text-rose-600">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </table>
          </TableWrap>
          <Pager meta={rulesMeta} onChange={setRulePage} />
        </Panel>
      ) : null}

      {tab === "flagged" ? (
        <Panel bodyClassName="p-3">
          <TableWrap>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <Th>گزارش</Th>
                  <Th>شهر</Th>
                  <Th>خلاصه</Th>
                  <Th>وضعیت</Th>
                  <Th> </Th>
                </tr>
              </thead>
              <tbody>
                {(flagged ?? []).length === 0 ? (
                  <EmptyTable message="مورد مشکوکی در صف نیست." colSpan={5} />
                ) : (
                  (flagged ?? []).map((row) => (
                    <Tr key={row.id}>
                      <Td>
                        <p className="font-bold">{row.title}</p>
                        <p className="mt-0.5 font-mono text-[8px] text-muted">{row.public_id}</p>
                      </Td>
                      <Td className="text-[10px]">{row.city_name}</Td>
                      <Td className="max-w-[260px] text-[9px] text-muted">{row.moderation_summary ?? "—"}</Td>
                      <Td><Pill value={row.status} /></Td>
                      <Td>
                        <Link href={`/admin/reports/view?id=${row.id}`} className="rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-brand">
                          بررسی
                        </Link>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </table>
          </TableWrap>
        </Panel>
      ) : null}

      {tab === "logs" ? (
        <Panel bodyClassName="p-3">
          <TableWrap>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <Th>زمان</Th>
                  <Th>کانال</Th>
                  <Th>فیلد</Th>
                  <Th>نتیجه</Th>
                  <Th>متن</Th>
                </tr>
              </thead>
              <tbody>
                {(logs ?? []).length === 0 ? (
                  <EmptyTable message="لاگی ثبت نشده." colSpan={5} />
                ) : (
                  (logs ?? []).map((log) => (
                    <Tr key={log.id}>
                      <Td className="whitespace-nowrap text-[9px] text-muted">{formatJalali(log.created_at, true)}</Td>
                      <Td className="text-[10px]">{log.channel}</Td>
                      <Td className="text-[9px] text-muted">{log.field}</Td>
                      <Td><Pill value={log.action} /></Td>
                      <Td className="max-w-[320px] truncate font-mono text-[9px] text-muted">{log.original_text}</Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </table>
          </TableWrap>
          <button type="button" onClick={reloadLogs} className="mt-2 text-[10px] font-bold text-brand">به‌روزرسانی لاگ‌ها</button>
        </Panel>
      ) : null}

      {tab === "test" ? (
        <Panel title="آزمایش متن" description="نرمال‌سازی و تطبیق قواعد بدون ذخیره محتوا">
          <Textarea value={testText} onChange={(event) => setTestText(event.target.value.slice(0, 2000))} rows={5} placeholder="متنی را برای آزمایش وارد کنید…" />
          <Button size="sm" className="mt-3" onClick={test} loading={testing} disabled={!testText.trim()}>
            <FlaskConical className="h-3.5 w-3.5" />
            آزمایش
          </Button>
          {testResult ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold">نتیجه:</span>
                <Pill value={testResult.action === "allowed" ? "clean" : testResult.action === "blocked" ? "rejected" : "flagged"} />
                <span className="text-[10px] text-muted">
                  {testResult.action === "allowed" ? "مجاز" : testResult.action === "blocked" ? "مسدود" : "نیاز به بررسی"}
                </span>
              </div>
              <div className="rounded-xl bg-surface-2/50 p-3">
                <p className="text-[9px] font-bold text-muted">متن نرمال‌شده</p>
                <p className="mt-1 font-mono text-[10px]">{testResult.normalized}</p>
              </div>
              {testResult.matches.length > 0 ? (
                <div className="space-y-1">
                  {testResult.matches.map((match, index) => (
                    <div key={index} className="flex items-center gap-2 rounded-lg border border-line/60 px-2 py-1.5 text-[10px]">
                      <ShieldCheck className="h-3 w-3 text-amber-500" />
                      دسته: {match.category} · شدت: {match.severity}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </Panel>
      ) : null}

      <Modal
        open={ruleModal !== null}
        onClose={() => setRuleModal(null)}
        title={ruleModal?.rule ? "ویرایش قاعده" : "قاعده جدید"}
        footer={
          <>
            <Button variant="outline" onClick={() => setRuleModal(null)}>انصراف</Button>
            <Button onClick={saveRule} loading={working}>ذخیره</Button>
          </>
        }
      >
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نوع" required>
              <Select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="word">کلمه</option>
                <option value="phrase">عبارت</option>
                <option value="regex">عبارت منظم</option>
                <option value="allow">استثنا (allow)</option>
              </Select>
            </Field>
            <Field label="شدت" required>
              <Select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })}>
                <option value="block">مسدود</option>
                <option value="review">بررسی</option>
              </Select>
            </Field>
          </div>
          <Field label="عبارت" required>
            <Input value={form.term} onChange={(event) => setForm({ ...form, term: event.target.value })} maxLength={190} dir="auto" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="دسته" required>
              <Input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} maxLength={50} />
            </Field>
            <Field label="یادداشت">
              <Input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} maxLength={255} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-[11px]">
            <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="h-4 w-4 accent-[rgb(var(--brand))]" />
            فعال
          </label>
          {formError ? <Alert variant="error">{formError}</Alert> : null}
        </div>
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="حذف قاعده"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>انصراف</Button>
            <Button variant="danger" onClick={deleteRule} loading={working}>حذف</Button>
          </>
        }
      >
        <p className="text-[11px]">قاعده «{deleting?.term}» حذف شود؟</p>
      </Modal>
    </AdminPage>
  );
}
