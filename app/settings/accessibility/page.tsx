"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { Action, ActionLink, EmptyState, PageHeading, SectionHeading, Surface, Workspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";

type Settings = {
  preferredLanguage: "en" | "ar"; textSize: "standard" | "large" | "larger"; contrast: "standard" | "high";
  reducedMotion: boolean; screenReaderAssistance: boolean; keyboardAssistance: boolean; plainLanguage: boolean;
  supportNote: string | null; version: number; updatedAt: string;
};
type History = { id: string; action: string; changedCodes: string[]; profileVersion: number; occurredAt: string };
type Workspace = { profile: Settings; history: History[]; options: { supportNoteLimit: number }; guidance: string };

const defaults: Omit<Settings, "version" | "updatedAt"> = { preferredLanguage: "en", textSize: "standard", contrast: "standard", reducedMotion: false, screenReaderAssistance: false, keyboardAssistance: false, plainLanguage: false, supportNote: null };

export default function AccessibilitySettingsPage() {
  const [lang] = useReyatiLocale(), ar = lang === "ar";
  const [data, setData] = useState<Workspace | null>(null), [form, setForm] = useState(defaults), [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/settings/accessibility", { cache: "no-store" }), payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || payload.error);
      setData(payload.data); setForm(payload.data.profile); setError("");
    } catch { setError(ar ? "تعذر تحميل إعداداتك. يمكنك إعادة المحاولة." : "Your settings could not be loaded. You can try again."); }
    finally { setLoading(false); }
  }, [ar]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);
  const dirty = useMemo(() => data ? (["preferredLanguage", "textSize", "contrast", "reducedMotion", "screenReaderAssistance", "keyboardAssistance", "plainLanguage", "supportNote"] as const).some((key) => (form[key] ?? "") !== (data.profile[key] ?? "")) : false, [data, form]);
  async function save() {
    if (!data || !dirty) return;
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/settings/accessibility", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update_settings", version: data.profile.version, ...form }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || payload.error);
      await load(); setMessage(ar ? "تم حفظ تفضيلاتك بأمان." : "Your preferences were saved securely.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : (ar ? "تعذر حفظ الإعدادات." : "The settings could not be saved.")); }
    finally { setSaving(false); }
  }
  const toggle = (key: "reducedMotion" | "screenReaderAssistance" | "keyboardAssistance" | "plainLanguage") => setForm((current) => ({ ...current, [key]: !current[key] }));
  return <main className={ui.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace><div className={ui.stack}>
      <PageHeading eyebrow={ar ? "تجربة مصممة لك" : "An experience shaped by you"} title={ar ? "اللغة وإمكانية الوصول" : "Language & accessibility"} description={ar ? "احفظ الطريقة التي تفضل بها قراءة واستخدام كيفايا وطلب المساعدة." : "Save how you prefer to read, navigate, and ask for help in Qivaya."} actions={<><ActionLink href="/account/security" icon="shield">{ar ? "أمان الحساب" : "Account security"}</ActionLink><ActionLink href="/notification-preferences" variant="quiet" icon="bell">{ar ? "الإشعارات" : "Notifications"}</ActionLink></>} />
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="info" /></span><div><b>{ar ? "تفضيلات للواجهة والدعم فقط" : "Interface and assistance preferences only"}</b><p>{ar ? "هذه ليست معلومات سريرية ولا تغيّر كل جهاز أو مسار رعاية تلقائياً." : "These are non-clinical preferences. They do not automatically change every device or care workflow."}</p></div></div>
      {message && <div className={`${ui.feedback} ${ui.feedbackSuccess}`} role="status"><p>{message}</p></div>}
      {error && <div className={`${ui.feedback} ${ui.feedbackError}`} role="alert"><p>{error}</p><Action onClick={() => void load()}>{ar ? "إعادة المحاولة" : "Try again"}</Action></div>}
      {loading ? <Surface><EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل إعداداتك" : "Loading your settings"} /></Surface> : data && <>
        <div className={ui.twoColumn}><div className={ui.stack}>
          <Surface><SectionHeading title={ar ? "اختر طريقة عرض المحتوى" : "Choose how content is presented"} description={ar ? "اللغة والقراءة" : "Language and reading"}/><div className={`${ui.formGrid} ${ui.panelBody}`}><label>{ar ? "اللغة المفضلة" : "Preferred language"}<select value={form.preferredLanguage} onChange={(event) => setForm((current) => ({ ...current, preferredLanguage: event.target.value as "en" | "ar" }))}><option value="en">English</option><option value="ar">العربية</option></select></label><label>{ar ? "حجم النص" : "Text size"}<select value={form.textSize} onChange={(event) => setForm((current) => ({ ...current, textSize: event.target.value as Settings["textSize"] }))}><option value="standard">{ar ? "قياسي" : "Standard"}</option><option value="large">{ar ? "كبير" : "Large"}</option><option value="larger">{ar ? "أكبر" : "Larger"}</option></select></label><label>{ar ? "التباين" : "Contrast"}<select value={form.contrast} onChange={(event) => setForm((current) => ({ ...current, contrast: event.target.value as Settings["contrast"] }))}><option value="standard">{ar ? "قياسي" : "Standard"}</option><option value="high">{ar ? "عالٍ" : "High"}</option></select></label></div></Surface>
          <Surface><SectionHeading title={ar ? "احفظ تفضيلات استخدامك" : "Save your interaction preferences"} description={ar ? "المساعدة والتفاعل" : "Assistance and interaction"}/><div className={`${ui.choiceList} ${ui.panelBody}`}>
            <Choice label={ar ? "تقليل الحركة" : "Reduced motion"} description={ar ? "تفضيل انتقالات وحركة أقل." : "Prefer fewer transitions and motion effects."} value={form.reducedMotion} onClick={() => toggle("reducedMotion")} ar={ar} />
            <Choice label={ar ? "مساعدة قارئ الشاشة" : "Screen-reader assistance"} description={ar ? "أخبر دعم كيفايا أنك تفضل المساعدة المتوافقة مع قارئ الشاشة." : "Tell Qivaya support you prefer screen-reader-compatible assistance."} value={form.screenReaderAssistance} onClick={() => toggle("screenReaderAssistance")} ar={ar} />
            <Choice label={ar ? "مساعدة لوحة المفاتيح" : "Keyboard assistance"} description={ar ? "تفضيل دعم التنقل بلوحة المفاتيح." : "Prefer support for keyboard navigation."} value={form.keyboardAssistance} onClick={() => toggle("keyboardAssistance")} ar={ar} />
            <Choice label={ar ? "لغة واضحة ومبسطة" : "Plain-language preference"} description={ar ? "تفضيل شرح مباشر بكلمات أبسط عند توفره." : "Prefer direct explanations with simpler wording when available."} value={form.plainLanguage} onClick={() => toggle("plainLanguage")} ar={ar} />
          </div></Surface>
          <Surface><SectionHeading title={ar ? "كيف يمكننا مساعدتك؟" : "How can we assist?"} description={`${ar ? "ملاحظة دعم اختيارية" : "Optional support note"} · ${(form.supportNote?.length ?? 0)}/${data.options.supportNoteLimit}`}/><div className={`${ui.formGrid} ${ui.panelBody}`}><label>{ar ? "اكتب طلباً عملياً غير سريري فقط" : "Enter a practical, non-clinical assistance request only"}<textarea maxLength={data.options.supportNoteLimit} rows={4} value={form.supportNote ?? ""} placeholder={ar ? "مثال: أفضل التنقل بلوحة المفاتيح أثناء مكالمة الدعم." : "Example: I prefer keyboard navigation during a support call."} onChange={(event) => setForm((current) => ({ ...current, supportNote: event.target.value }))} /><small>{ar ? "لا تضع تشخيصاً أو دواءً أو تفاصيل طبية هنا." : "Do not enter diagnoses, medicines, or medical details here."}</small></label></div></Surface>
        </div><Surface><SectionHeading title={ar ? "معاينة اختيارك" : "Your preference preview"}/><div className={ui.panelBody}><div className={ui.previewCard} data-size={form.textSize} data-contrast={form.contrast}><b>Aa</b><h2>{ar ? "رعاية أوضح، بخطوات أبسط" : "Clearer care, simpler steps"}</h2><p>{ar ? "هذه معاينة فقط لتفضيلات القراءة." : "This is a preview of your reading preferences only."}</p><Action>{ar ? "زر نموذجي" : "Example button"}</Action></div></div></Surface></div>
        <div className={ui.feedback}><div><b>{dirty ? (ar ? "لديك تغييرات غير محفوظة" : "You have unsaved changes") : (ar ? "إعداداتك محفوظة" : "Your settings are saved")}</b><p>{ar ? "لا نستخدم هذه الخيارات لتعديل الرعاية السريرية." : "We do not use these choices to adjust clinical care."}</p></div><Action variant="primary" disabled={!dirty || saving} onClick={() => void save()}>{saving ? (ar ? "جارٍ الحفظ…" : "Saving…") : (ar ? "حفظ التفضيلات" : "Save preferences")}</Action></div>
        <Surface><SectionHeading title={ar ? "آخر تغييراتك" : "Your recent changes"} description={ar ? "سجل غير قابل للتعديل" : "Immutable history"}/>{data.history.length === 0 ? <EmptyState icon="check" title={ar ? "لا توجد تغييرات مسجلة بعد" : "No recorded changes yet"} /> : <ul className={ui.historyList}>{data.history.slice(0, 8).map((item) => <li className={ui.historyItem} key={item.id}><div><b>{ar ? "تم تحديث التفضيلات" : "Preferences updated"}</b><small>{item.changedCodes.length} {ar ? "تغيير مشفر" : "coded change(s)"}</small></div><span>v{item.profileVersion}</span><time>{new Date(item.occurredAt).toLocaleString(ar ? "ar-QA" : "en-QA")}</time></li>)}</ul>}</Surface>
      </>}
    </div></Workspace>
  </main>;
}

function Choice({ label, description, value, onClick, ar }: { label: string; description: string; value: boolean; onClick: () => void; ar: boolean }) {
  return <div className={ui.choiceRow}><div><b>{label}</b><small>{description}</small></div><button type="button" className={`${ui.switch} ${value ? ui.switchOn : ""}`} role="switch" aria-checked={value} aria-label={`${label}: ${value ? (ar ? "مفعّل" : "on") : (ar ? "متوقف" : "off")}`} onClick={onClick} /></div>;
}
