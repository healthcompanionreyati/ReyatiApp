"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { ActionLink, PageHeading, Workspace as QivayaWorkspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "@/app/appointment-journey.module.css";

type Module = "api_contracts" | "api_deprecations" | "integration_retention" | "partner_sla" | "exchange_purposes";
type Row = Record<string, unknown>;
type Data = { records: Row[]; notice: string };
const config = {
  api_contracts: { path: "api-contracts", en: "API contract versions", ar: "إصدارات عقود الواجهة" },
  api_deprecations: { path: "api-deprecations", en: "API deprecation plans", ar: "خطط إيقاف الواجهات" },
  integration_retention: { path: "integration-retention", en: "Integration data retention", ar: "الاحتفاظ ببيانات التكامل" },
  partner_sla: { path: "partner-sla", en: "Partner service levels", ar: "مستويات خدمة الشركاء" },
  exchange_purposes: { path: "exchange-purposes", en: "Exchange purpose mappings", ar: "تعيين أغراض التبادل" },
} as const;
const label = (value: string) => value.replaceAll("_", " ");
const options = (values: string[]) => values.map((value) => <option key={value} value={value}>{label(value)}</option>);
const recordName = (row: Row) => String(row.contractReference ?? row.planReference ?? row.policyReference ?? row.commitmentReference ?? row.mappingReference ?? "Record").replaceAll("_", " ");
const recordDetails = (row: Row) => [row.versionLabel, row.compatibilityClass, row.schemaState, row.consumerImpactBand, row.noticeWindowBand, row.migrationGuideState, row.sunsetReadiness, row.dataClass, row.retentionBand, row.legalHoldHandling, row.deletionEvidenceState, row.partnerReference, row.serviceClass, row.availabilityBand, row.recoveryBand, row.exchangeFamily, row.purposeCode, row.consentRequirement, row.minimumDataBand].filter(Boolean).map(String).map(label).join(" · ");

export default function IntegrationLifecycleWorkspace({ module }: { module: Module }) {
  const current = config[module], [locale] = useReyatiLocale(), arabic = locale === "ar";
  const [data, setData] = useState<Data | null>(null), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const endpoint = `/api/admin/${current.path}`;
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const payload = await response.json().catch(() => ({})) as { data?: Data; message?: string };
      if (!response.ok || !payload.data) throw Error(payload.message ?? "Unable to load records");
      setData(payload.data);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unavailable"); }
  }, [endpoint]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);
  async function send(body: Row) {
    setBusy(true); setError("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) throw Error(payload.message ?? "Unable to save");
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to save"); }
    finally { setBusy(false); }
  }
  async function create(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = event.currentTarget; await send({ action: "create", ...Object.fromEntries(new FormData(form).entries()) }); form.reset(); }
  const recordCount = data?.records.length ?? 0;

  return <main id="main-content" className={ui.page} dir={arabic ? "rtl" : "ltr"}>
    <QivayaWorkspace><div className={ui.stack}>
      <PageHeading eyebrow={arabic ? "دورة حياة التكامل" : "Integration lifecycle"} title={arabic ? current.ar : current.en} description={arabic ? "حوكمة بمراجعة بشرية مستقلة دون آثار تشغيلية." : "Lifecycle governance with independent human review and no runtime side effects."} actions={<><ActionLink href="/admin" icon="home">{arabic ? "مركز العمليات" : "Operations home"}</ActionLink><ActionLink href="/admin/audit" variant="quiet" icon="shield">{arabic ? "سجل التدقيق" : "Audit ledger"}</ActionLink></>} />
      <div className={ui.statGrid}>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="records" /></span><div><b>{recordCount}</b><p>{arabic ? "سجلات الأدلة" : "Evidence records"}</p></div></div>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="user" /></span><div><b>{arabic ? "مستقلة" : "Independent"}</b><p>{arabic ? "المراجعة البشرية" : "Human review"}</p></div></div>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="shield" /></span><div><b>{arabic ? "معطّل" : "Disabled"}</b><p>{arabic ? "التنفيذ التلقائي" : "Automatic enforcement"}</p></div></div>
      </div>
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="shield" /></span><div><b>{arabic ? "أدلة فقط" : "Evidence only"}</b><p>{arabic ? "لا نشر للعقود أو توجيه للحركة أو حذف للبيانات أو تنفيذ لاتفاقيات الخدمة أو فرض تلقائي للموافقة." : "No contract publication, traffic routing, record deletion, SLA enforcement, consent enforcement, or external exchange."}</p></div></div>
      {error && <div className={styles.error} role="alert">{error}<button onClick={() => void load()}>{arabic ? "إعادة المحاولة" : "Retry"}</button></div>}
      <div className={styles.grid}>
        <form className={styles.panel} onSubmit={create}>
          <div className={styles.panelHead}><div><small>{arabic ? "دليل جديد" : "NEW EVIDENCE"}</small><h2>{arabic ? "إضافة مسودة" : "Add evidence draft"}</h2></div></div>
          {module === "api_contracts" && <><label>Contract reference<input name="contractReference" required maxLength={160} /></label><label>Version label<input name="versionLabel" required maxLength={40} /></label><label>Compatibility<select name="compatibilityClass">{options(["additive_compatible", "breaking_review_required", "security_accelerated"])}</select></label><label>Schema state<select name="schemaState">{options(["draft", "lint_passed", "compatibility_checked"])}</select></label><label>Consumer impact<select name="consumerImpactBand">{options(["none_known", "bounded_consumers", "broad_review"])}</select></label></>}
          {module === "api_deprecations" && <><label>Plan reference<input name="planReference" required maxLength={160} /></label><label>Contract reference<input name="contractReference" required maxLength={160} /></label><label>Notice window<select name="noticeWindowBand">{options(["under_30_days", "30_to_90_days", "over_90_days"])}</select></label><label>Migration guide<select name="migrationGuideState">{options(["not_started", "drafted", "reviewed"])}</select></label><label>Sunset readiness<select name="sunsetReadiness">{options(["blocked", "consumer_migration_pending", "evidence_complete_not_scheduled"])}</select></label></>}
          {module === "integration_retention" && <><label>Policy reference<input name="policyReference" required maxLength={160} /></label><label>Data class<select name="dataClass">{options(["webhook_metadata", "exchange_audit", "reconciliation_evidence", "mapping_artifact", "sandbox_fixture"])}</select></label><label>Retention<select name="retentionBand">{options(["under_30_days", "30_to_180_days", "181_to_365_days", "over_365_days_review"])}</select></label><label>Legal holds<select name="legalHoldHandling">{options(["exclude_active_holds", "manual_hold_check", "not_applicable"])}</select></label><label>Deletion evidence<select name="deletionEvidenceState">{options(["not_defined", "procedure_drafted", "synthetic_verified"])}</select></label></>}
          {module === "partner_sla" && <><label>Commitment reference<input name="commitmentReference" required maxLength={160} /></label><label>Partner reference<input name="partnerReference" required maxLength={160} /></label><label>Service class<select name="serviceClass">{options(["directory", "appointments", "payments", "fulfilment", "clinical_exchange"])}</select></label><label>Availability<select name="availabilityBand">{options(["best_effort", "99_0_target", "99_5_target", "99_9_review"])}</select></label><label>Recovery<select name="recoveryBand">{options(["under_1_hour", "1_to_4_hours", "4_to_24_hours", "manual_agreement"])}</select></label></>}
          {module === "exchange_purposes" && <><label>Mapping reference<input name="mappingReference" required maxLength={160} /></label><label>Exchange family<select name="exchangeFamily">{options(["directory", "appointment", "encounter_summary", "orders_results", "consent_audit"])}</select></label><label>Purpose<select name="purposeCode">{options(["care_delivery", "care_coordination", "payment_operations", "patient_requested_share", "security_audit"])}</select></label><label>Consent requirement<select name="consentRequirement">{options(["explicit_patient_consent", "care_relationship_policy", "legal_operational_basis", "not_permitted_until_review"])}</select></label><label>Minimum data<select name="minimumDataBand">{options(["metadata_only", "bounded_summary", "order_specific", "result_specific"])}</select></label></>}
          <button disabled={busy}>{busy ? (arabic ? "جارٍ الحفظ…" : "Saving…") : (arabic ? "حفظ المسودة" : "Save draft")}</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><small>{arabic ? "مسودات الأدلة" : "EVIDENCE DRAFTS"}</small><h2>{arabic ? current.ar : current.en}</h2></div><span>{recordCount}</span></div><p>{data?.notice}</p>
          {!recordCount ? <div className={styles.empty}><b>{arabic ? "لا توجد سجلات" : "No records yet"}</b><span>{arabic ? "ستظهر مسودات الأدلة هنا." : "Evidence drafts will appear here."}</span></div> : <div className={styles.list}>{data?.records.map((row) => <article key={String(row.id)}><div className={styles.cardTop}><b>{recordName(row)}</b><span>{label(String(row.status))}</span></div><p>{recordDetails(row)}</p>{row.status === "draft" && <button disabled={busy} onClick={() => void send({ action: "submit", recordId: row.id, version: row.version })}>{arabic ? "إرسال للمراجعة" : "Submit for review"}</button>}{row.status === "submitted" && <div><button disabled={busy} onClick={() => void send({ action: "review", decisionCode: "evidence_reviewed", recordId: row.id, version: row.version })}>{arabic ? "مراجعة الأدلة" : "Review evidence"}</button><button disabled={busy} onClick={() => void send({ action: "review", decisionCode: "returned", recordId: row.id, version: row.version })}>{arabic ? "إعادة" : "Return"}</button></div>}</article>)}</div>}
        </section>
      </div>
    </div></QivayaWorkspace>
  </main>;
}
