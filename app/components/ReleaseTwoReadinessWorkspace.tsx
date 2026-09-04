"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { ActionLink, PageHeading, Workspace as QivayaWorkspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "@/app/appointment-journey.module.css";

type Module = "external_connections" | "wearable_connections" | "interoperability_profiles" | "data_quality_operations" | "tenant_experience";
type Row = Record<string, unknown>;
type Data = { records: Row[]; notice: string; foundationOnly: boolean };
const config = {
  external_connections: { path: "connections", en: "External health connections", ar: "اتصالات السجلات الخارجية", intro: "Record a request to connect a health source when an approved integration becomes available." },
  wearable_connections: { path: "device-connections", en: "Wearable connections", ar: "اتصالات الأجهزة القابلة للارتداء", intro: "Record a consent-bound device connection request without importing device data." },
  interoperability_profiles: { path: "admin/interoperability", en: "Interoperability profiles", ar: "ملفات التشغيل البيني", intro: "Prepare bounded FHIR or API profile evidence without activating an external adapter." },
  data_quality_operations: { path: "admin/data-quality-operations", en: "Data-quality operations", ar: "عمليات جودة البيانات", intro: "Prepare human-review rules without automatically repairing or changing records." },
  tenant_experience: { path: "admin/tenant-experience", en: "Tenant experience governance", ar: "حوكمة تجربة المؤسسة", intro: "Prepare bounded co-branding proposals without changing the live Qivaya experience." },
} as const;
const label = (value: string) => value.replace(/^reyati(?=_|$)/i, "Qivaya").replaceAll("_", " ");
const options = (values: string[]) => values.map((value) => <option key={value} value={value}>{label(value)}</option>);
const recordName = (row: Row) => String(row.systemType ?? row.deviceCategory ?? row.profileName ?? row.metricCode ?? row.experienceName ?? "Record").replaceAll("_", " ");
const recordDetails = (row: Row) => [row.organizationReference, row.requestedScope, row.dataScope, row.purposeCode, row.standardVersion, row.resourceScope, row.partnerReference, row.thresholdBand, row.responseCode, row.tenantReference, row.localeSet, row.themeTokenSet].filter(Boolean).map(String).map(label).join(" · ");

export default function ReleaseTwoReadinessWorkspace({ module }: { module: Module }) {
  const current = config[module], [locale] = useReyatiLocale(), arabic = locale === "ar";
  const [data, setData] = useState<Data | null>(null), [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const endpoint = `/api/${current.path}`;
  const isPatientRoute = module === "external_connections" || module === "wearable_connections";
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (response.status === 401) { location.assign(`/sign-in?redirect_url=/${current.path}`); return; }
      const payload = await response.json().catch(() => ({})) as { data?: Data; message?: string };
      if (!response.ok || !payload.data) throw Error(payload.message ?? "Unable to load readiness records");
      setData(payload.data);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load readiness records"); }
    finally { setLoading(false); }
  }, [endpoint, current.path]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);
  async function send(body: Row) {
    setBusy(true); setError("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) throw Error(payload.message ?? "Unable to save");
      setNotice(arabic ? "تم حفظ دليل الجاهزية." : "Readiness evidence saved."); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to save"); }
    finally { setBusy(false); }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const body = Object.fromEntries(new FormData(form).entries()) as Row; body.action = "create";
    if (isPatientRoute) body.consentAcknowledged = true;
    await send(body); form.reset();
  }
  const recordCount = data?.records.length ?? 0, homeHref = isPatientRoute ? "/wallet" : "/admin";

  return <main id="main-content" className={ui.page} dir={arabic ? "rtl" : "ltr"}>
    <QivayaWorkspace><div className={ui.stack}>
      <PageHeading eyebrow={arabic ? "جاهزية الخدمات" : "Service readiness"} title={arabic ? current.ar : current.en} description={arabic ? "أدلة جاهزية تحت سيطرة الإنسان مع بقاء كل تأثير خارجي معطلاً." : current.intro} actions={<><ActionLink href={homeHref} icon={isPatientRoute ? "records" : "home"}>{isPatientRoute ? (arabic ? "المحفظة الصحية" : "Health wallet") : (arabic ? "مركز العمليات" : "Operations home")}</ActionLink><ActionLink href={isPatientRoute ? "/support" : "/admin/audit"} variant="quiet" icon="shield">{isPatientRoute ? (arabic ? "الدعم" : "Support") : (arabic ? "سجل التدقيق" : "Audit ledger")}</ActionLink></>} />
      <div className={ui.statGrid}>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="records" /></span><div><b>{recordCount}</b><p>{arabic ? "سجلات الجاهزية" : "Readiness records"}</p></div></div>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="user" /></span><div><b>{arabic ? "بشرية" : "Human"}</b><p>{arabic ? "سلطة القرار" : "Decision authority"}</p></div></div>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="shield" /></span><div><b>{data?.foundationOnly === false ? (arabic ? "مقيّد" : "Restricted") : (arabic ? "معطّل" : "Disabled")}</b><p>{arabic ? "التأثير الخارجي" : "External effects"}</p></div></div>
      </div>
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="shield" /></span><div><b>{arabic ? "غير متصل · لا تغييرات تشغيلية" : "Not connected · no runtime changes"}</b><p>{arabic ? "لا تبادل خارجي أو استيراد أجهزة أو تفعيل ملفات أو إصلاح تلقائي أو تطبيق سمة." : "No external exchange, device import, profile activation, automatic repair, or live theme application."}</p></div></div>
      {error && <div className={styles.error} role="alert">{error}<button onClick={() => void load()}>{arabic ? "إعادة المحاولة" : "Retry"}</button></div>}
      {notice && <div className={styles.notice}>{notice}</div>}
      <div className={styles.grid}>
        <form className={styles.panel} onSubmit={create}>
          <div className={styles.panelHead}><div><small>{arabic ? "سجل جاهزية جديد" : "NEW READINESS RECORD"}</small><h2>{arabic ? "إنشاء مسودة" : "Create a draft"}</h2></div></div>
          {module === "external_connections" && <><label>System type<select name="systemType">{options(["hospital_ehr", "clinic_ehr", "laboratory_lis", "imaging_ris", "other"])}</select></label><label>Organization reference<input name="organizationReference" maxLength={120} required /></label><label>Requested scope<select name="requestedScope">{options(["visit_summaries", "laboratory_results", "imaging_reports", "medication_history", "selected_records"])}</select></label><p>I understand this records a request only and does not connect a system.</p></>}
          {module === "wearable_connections" && <><label>Device category<select name="deviceCategory">{options(["fitness_tracker", "smart_watch", "blood_pressure_device", "glucose_device", "other"])}</select></label><label>Data scope<select name="dataScope">{options(["activity", "sleep", "heart_rate", "blood_pressure", "glucose"])}</select></label><label>Purpose<select name="purposeCode">{options(["personal_tracking", "care_discussion", "wellness_review"])}</select></label><p>I understand no device data is imported or clinically interpreted.</p></>}
          {module === "interoperability_profiles" && <><label>Profile name<input name="profileName" maxLength={120} required /></label><label>Standard<select name="standardVersion">{options(["fhir_r4", "fhir_r5", "custom_api"])}</select></label><label>Resource scope<select name="resourceScope">{options(["patient", "appointment", "encounter", "observation", "diagnostic_report", "medication"])}</select></label><label>Partner reference<input name="partnerReference" maxLength={120} required /></label></>}
          {module === "data_quality_operations" && <><label>Metric<select name="metricCode">{options(["completeness", "freshness", "duplicate_rate", "source_coverage", "mapping_accuracy"])}</select></label><label>Resource scope<select name="resourceScope">{options(["patient", "appointment", "encounter", "observation", "diagnostic_report", "medication"])}</select></label><label>Threshold band<select name="thresholdBand">{options(["informational", "review_required", "blocking"])}</select></label><label>Response<select name="responseCode">{options(["record_only", "human_review", "quarantine_candidate"])}</select></label></>}
          {module === "tenant_experience" && <><label>Tenant reference<input name="tenantReference" maxLength={120} required /></label><label>Experience name<input name="experienceName" maxLength={120} required /></label><label>Locales<select name="localeSet">{options(["en_ar", "en_only", "ar_only"])}</select></label><label>Theme scope<select name="themeTokenSet">{options(["reyati_standard", "tenant_accent_only", "co_branded_header"])}</select></label></>}
          <button disabled={busy}>{busy ? (arabic ? "جارٍ الحفظ…" : "Saving…") : (arabic ? "حفظ المسودة" : "Save draft")}</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><small>{arabic ? "أدلة الجاهزية" : "READINESS EVIDENCE"}</small><h2>{arabic ? current.ar : current.en}</h2></div><span>{recordCount}</span></div><p>{data?.notice}</p>
          {loading ? <div className={styles.empty}>{arabic ? "جارٍ التحميل…" : "Loading…"}</div> : !recordCount ? <div className={styles.empty}><b>{arabic ? "لا توجد مسودات بعد" : "No drafts yet"}</b><span>{arabic ? "ستظهر أدلة الجاهزية هنا." : "Readiness evidence will appear here."}</span></div> : <div className={styles.list}>{data?.records.map((row) => <article key={String(row.id)}><div className={styles.cardTop}><b>{recordName(row)}</b><span>{label(String(row.status))}</span></div><p>{recordDetails(row)}</p>{row.status !== "archived" && row.status !== "withdrawn" && <button disabled={busy} onClick={() => void send({ action: "archive", recordId: row.id, version: row.version })}>{arabic ? "أرشفة" : "Archive"}</button>}</article>)}</div>}
        </section>
      </div>
    </div></QivayaWorkspace>
  </main>;
}
