"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { Action, ActionLink, EmptyState, PageHeading, SectionHeading, StatusBadge, Surface, Workspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";

type Settings = { reyatiDisplayName: string | null; preferredLanguage: "en" | "ar"; timezone: string; contactDisplayPreference: "masked" | "identity_email" | "hidden"; emergencyContactReference: string | null; communicationSupportNeeds: string | null; completionState: "in_progress" | "complete"; version: number; updatedAt: string };
type Workspace = {
  identity: { displayName: string; email: string; contactStatus: string; identityOwned: boolean; editableInReyati: boolean; verificationClaim: string };
  settings: Settings; history: Array<{ id: string; action: string; changedCodes: string[]; profileVersion: number; occurredAt: string }>;
  options: { timezones: string[]; displayNameLimit: number; emergencyContactReferenceLimit: number; communicationSupportNeedsLimit: number };
};
const editableKeys = ["reyatiDisplayName", "preferredLanguage", "timezone", "contactDisplayPreference", "emergencyContactReference", "communicationSupportNeeds", "completionState"] as const;

export default function PatientProfilePage() {
  const [lang] = useReyatiLocale(), ar = lang === "ar";
  const [data, setData] = useState<Workspace | null>(null), [form, setForm] = useState<Settings | null>(null), [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try { const response = await fetch("/api/account/profile", { cache: "no-store" }), payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(payload.message || payload.error); setData(payload.data); setForm(payload.data.settings); setError(""); }
    catch { setError(ar ? "تعذر تحميل ملفك. يمكنك إعادة المحاولة." : "Your profile could not be loaded. You can try again."); }
    finally { setLoading(false); }
  }, [ar]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);
  const dirty = useMemo(() => !!(data && form && editableKeys.some((key) => (form[key] ?? "") !== (data.settings[key] ?? ""))), [data, form]);
  async function save() {
    if (!data || !form || !dirty) return; setSaving(true); setError(""); setMessage("");
    try { const response = await fetch("/api/account/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update_profile", ...form, version: data.settings.version }) }), payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(payload.message || payload.error); await load(); setMessage(ar ? "تم حفظ ملفك بأمان." : "Your profile was saved securely."); }
    catch (reason) { setError(reason instanceof Error ? reason.message : (ar ? "تعذر حفظ الملف." : "The profile could not be saved.")); }
    finally { setSaving(false); }
  }
  const patch = <K extends keyof Settings>(key: K, value: Settings[K]) => setForm((current) => current ? { ...current, [key]: value } : current);
  return <main id="main-content" className={ui.page} dir={ar ? "rtl" : "ltr"}>
    <Workspace><div className={ui.stack}>
      <PageHeading eyebrow={ar ? "ملفك تحت سيطرتك" : "Your profile, under your control"} title={ar ? "الملف الشخصي وبيانات الاتصال" : "Profile & contact details"} description={ar ? "اختر كيف تظهر داخل كيفايا وكيف يمكننا دعم تواصلك، دون تغيير هوية تسجيل الدخول." : "Choose how you appear inside Qivaya and how we can support communication—without changing your sign-in identity."} actions={<><ActionLink href="/account/security" icon="shield">{ar ? "أمان الحساب" : "Security"}</ActionLink><ActionLink href="/settings/accessibility" variant="quiet" icon="settings">{ar ? "إمكانية الوصول" : "Accessibility"}</ActionLink></>} />
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="shield" /></span><div><b>{ar ? "هوية تسجيل الدخول للقراءة فقط" : "Sign-in identity is read-only"}</b><p>{ar ? "البريد والاسم واردان من جلسة تسجيل الدخول. كيفايا لا يغيرهما ولا يدّعي التحقق من بيانات الاتصال." : "The email and identity name come from your sign-in session. Qivaya does not change them or claim contact verification."}</p></div></div>
      {message && <div className={`${ui.feedback} ${ui.feedbackSuccess}`} role="status"><p>{message}</p></div>}{error && <div className={`${ui.feedback} ${ui.feedbackError}`} role="alert"><p>{error}</p><Action onClick={() => void load()}>{ar ? "إعادة المحاولة" : "Try again"}</Action></div>}
      {loading ? <Surface><EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل ملفك" : "Loading your profile"}/></Surface> : data && form && <>
        <Surface><div className={ui.row}><span className={ui.avatar}>{data.identity.displayName.slice(0, 2).toUpperCase()}</span><div className={ui.rowCopy}><b>{data.identity.displayName}</b><small>{data.identity.email}</small></div><StatusBadge tone="neutral">{ar ? "للقراءة فقط" : "Read-only identity"}</StatusBadge></div></Surface>
        <div className={ui.coverageGrid}>
          <Surface><SectionHeading title={ar ? "كيف تظهر في كيفايا" : "How you appear in Qivaya"} description={ar ? "اسم عرض وتفضيلات داخل حسابك" : "Display and account preferences"}/><div className={`${ui.formGrid} ${ui.panelBody}`}><label>{ar ? "اسم العرض" : "Qivaya display name"}<input maxLength={data.options.displayNameLimit} value={form.reyatiDisplayName ?? ""} onChange={(event) => patch("reyatiDisplayName", event.target.value)} placeholder={data.identity.displayName}/></label><label>{ar ? "اللغة المفضلة" : "Preferred language"}<select value={form.preferredLanguage} onChange={(event) => patch("preferredLanguage", event.target.value as "en" | "ar")}><option value="en">English</option><option value="ar">العربية</option></select></label><label>{ar ? "المنطقة الزمنية" : "Timezone"}<select value={form.timezone} onChange={(event) => patch("timezone", event.target.value)}>{data.options.timezones.map((zone) => <option key={zone}>{zone}</option>)}</select></label></div></Surface>
          <Surface><SectionHeading title={ar ? "عرض بيانات الاتصال" : "Contact display"} description={ar ? "يؤثر على العرض داخل حسابك فقط" : "Controls presentation inside your account only"}/><div className={`${ui.choiceGrid} ${ui.panelBody}`}>{(["masked", "identity_email", "hidden"] as const).map((choice) => <label className={`${ui.choiceCard} ${form.contactDisplayPreference === choice ? ui.choiceCardActive : ""}`} key={choice}><input type="radio" name="contact-display" checked={form.contactDisplayPreference === choice} onChange={() => patch("contactDisplayPreference", choice)}/><span><b>{choice === "masked" ? (ar ? "مخفي جزئياً" : "Masked") : choice === "identity_email" ? (ar ? "بريد الهوية" : "Identity email") : (ar ? "مخفي" : "Hidden")}</b><small>{choice === "masked" ? "a•••@•••" : choice === "identity_email" ? data.identity.email : (ar ? "لا يظهر" : "Not shown")}</small></span></label>)}</div></Surface>
          <Surface><SectionHeading title={ar ? "مرجع جهة اتصال للطوارئ" : "Emergency contact reference"} description={ar ? "يدخله المستخدم، وهو اختياري وليس وسيلة اتصال موثّقة" : "User-entered, optional, and not a verified contact method"}/><div className={`${ui.formGrid} ${ui.panelBody}`}><label>{ar ? "مرجع مختصر" : "Short reference"}<textarea maxLength={data.options.emergencyContactReferenceLimit} value={form.emergencyContactReference ?? ""} onChange={(event) => patch("emergencyContactReference", event.target.value)} /><small>{ar ? "كيفايا ليست خدمة إرسال طوارئ. اتصل بـ 999 في قطر عند وجود خطر فوري." : "Qivaya is not an emergency dispatch service. Call 999 in Qatar for immediate danger."}</small></label></div></Surface>
          <Surface><SectionHeading title={ar ? "احتياجات دعم التواصل" : "Communication support needs"} description={ar ? "مساعدة عملية غير سريرية" : "Practical, non-clinical assistance"}/><div className={`${ui.formGrid} ${ui.panelBody}`}><label>{ar ? "كيف يمكننا دعم التواصل؟" : "How can communication be easier?"}<textarea maxLength={data.options.communicationSupportNeedsLimit} value={form.communicationSupportNeeds ?? ""} onChange={(event) => patch("communicationSupportNeeds", event.target.value)} /><small>{ar ? "لا تُستنتج احتياجات سريرية. لا تدخل تشخيصات أو أدوية هنا." : "No clinical needs are inferred. Do not enter diagnoses or medicines here."}</small></label></div></Surface>
        </div>
        <div className={ui.feedback}><div><b>{dirty ? (ar ? "لديك تغييرات غير محفوظة" : "You have unsaved changes") : (ar ? "ملفك محفوظ" : "Your profile is saved")}</b><p>{ar ? "يمكنك العودة وتحديث هذه المعلومات في أي وقت." : "You can return and update these details at any time."}</p></div><label className={ui.field}>{ar ? "حالة الملف" : "Profile state"}<select value={form.completionState} onChange={(event) => patch("completionState", event.target.value as "in_progress" | "complete")}><option value="in_progress">{ar ? "قيد الإعداد" : "In progress"}</option><option value="complete">{ar ? "مكتمل" : "Complete"}</option></select></label><Action variant="primary" disabled={!dirty || saving} onClick={() => void save()}>{saving ? (ar ? "جارٍ الحفظ…" : "Saving…") : (ar ? "حفظ الملف" : "Save profile")}</Action></div>
        <Surface><SectionHeading title={ar ? "نشاط الملف" : "Profile activity"} description={ar ? "سجل مشفر غير قابل للتعديل" : "Immutable coded history"}/>{data.history.length === 0 ? <EmptyState icon="check" title={ar ? "لا توجد تغييرات مسجلة بعد" : "No recorded changes yet"}/> : <ul className={ui.historyList}>{data.history.map((event) => <li className={ui.historyItem} key={event.id}><div><b>{ar ? "تم تحديث الملف" : "Profile updated"}</b><small>{event.changedCodes.map((code) => code.replaceAll("_", " ")).join(" · ")}</small></div><time>{new Date(event.occurredAt).toLocaleString(ar ? "ar-QA" : "en-QA")}</time></li>)}</ul>}</Surface>
      </>}
    </div></Workspace>
  </main>;
}
