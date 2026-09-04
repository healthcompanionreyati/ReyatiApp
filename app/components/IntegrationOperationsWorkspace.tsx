"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { ActionLink, PageHeading, Workspace as QivayaWorkspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "@/app/appointment-journey.module.css";

type Module = "vendor_registry" | "connection_onboarding" | "data_mappings" | "migration_rehearsals" | "integration_incidents";
type Row = Record<string, unknown>;
type Data = { records: Row[]; notice: string };
const config = {
  vendor_registry: { path: "integration-vendors", en: "Integration vendor registry", ar: "سجل موردي التكامل" },
  connection_onboarding: { path: "connection-onboarding", en: "Connection onboarding", ar: "إعداد الاتصال" },
  data_mappings: { path: "data-mappings", en: "Data mapping governance", ar: "حوكمة تعيين البيانات" },
  migration_rehearsals: { path: "migration-rehearsals", en: "Migration rehearsals", ar: "تمارين ترحيل البيانات" },
  integration_incidents: { path: "integration-incidents", en: "Integration incidents", ar: "حوادث التكامل" },
} as const;
const label = (value: string) => value.replaceAll("_", " ");
const options = (values: string[]) => values.map((value) => <option key={value} value={value}>{label(value)}</option>);
const recordName = (row: Row) => String(row.vendorReference ?? row.connectionReference ?? row.mappingReference ?? row.migrationReference ?? row.incidentReference ?? "Record").replaceAll("_", " ");
const recordDetails = (row: Row) => [row.vendorCategory, row.dataResidencyBand, row.assuranceState, row.protocolCode, row.environmentCode, row.readinessBand, row.sourceResource, row.targetResource, row.terminologyState, row.validationBand, row.sourceClass, row.recordBand, row.validationScope, row.rollbackState, row.severityBand, row.symptomCode, row.containmentState].filter(Boolean).map(String).map(label).join(" · ");

export default function IntegrationOperationsWorkspace({ module }: { module: Module }) {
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
      <PageHeading eyebrow={arabic ? "عمليات التكامل" : "Integration operations"} title={arabic ? current.ar : current.en} description={arabic ? "أدلة تشغيلية تحت السيطرة البشرية دون آثار خارجية أو تلقائية." : "Human-controlled operational evidence without external or automatic side effects."} actions={<><ActionLink href="/admin" icon="home">{arabic ? "مركز العمليات" : "Operations home"}</ActionLink><ActionLink href="/admin/audit" variant="quiet" icon="shield">{arabic ? "سجل التدقيق" : "Audit ledger"}</ActionLink></>} />
      <div className={ui.statGrid}>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="records" /></span><div><b>{recordCount}</b><p>{arabic ? "السجلات التشغيلية" : "Operational records"}</p></div></div>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="user" /></span><div><b>{arabic ? "بشرية" : "Human"}</b><p>{arabic ? "سلطة القرار" : "Decision authority"}</p></div></div>
        <div className={ui.statCard}><span className={ui.statIcon}><Icon name="shield" /></span><div><b>{arabic ? "معطّل" : "Disabled"}</b><p>{arabic ? "التفعيل الخارجي" : "External activation"}</p></div></div>
      </div>
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="shield" /></span><div><b>{arabic ? "أدلة فقط" : "Evidence only"}</b><p>{arabic ? "لا اعتماد للموردين أو تفعيل للاتصالات أو تطبيق للتعيينات أو ترحيل للسجلات أو حل تلقائي للحوادث." : "No vendor approval, connection activation, mapping application, record migration, or automatic incident resolution."}</p></div></div>
      {error && <div className={styles.error} role="alert">{error}<button onClick={() => void load()}>{arabic ? "إعادة المحاولة" : "Retry"}</button></div>}
      <div className={styles.grid}>
        <form className={styles.panel} onSubmit={create}>
          <div className={styles.panelHead}><div><small>{arabic ? "دليل جديد" : "NEW EVIDENCE"}</small><h2>{arabic ? "إضافة مسودة" : "Add draft evidence"}</h2></div></div>
          {module === "vendor_registry" && <><label>Vendor reference<input name="vendorReference" required maxLength={160} /></label><label>Category<select name="vendorCategory">{options(["ehr_his", "laboratory_lis", "imaging_ris_pacs", "wearable_platform", "identity_or_messaging", "other"])}</select></label><label>Residency<select name="dataResidencyBand">{options(["qatar_confirmed", "regional_review", "unknown_review_required"])}</select></label><label>Assurance<select name="assuranceState">{options(["not_started", "documents_requested", "under_review", "evidence_complete"])}</select></label></>}
          {module === "connection_onboarding" && <><label>Connection reference<input name="connectionReference" required maxLength={160} /></label><label>Vendor reference<input name="vendorReference" required maxLength={160} /></label><label>Protocol<select name="protocolCode">{options(["fhir_r4", "fhir_r5", "hl7_v2", "dicom", "rest_api", "sftp_batch"])}</select></label><label>Environment<select name="environmentCode">{options(["sandbox", "uat", "production_candidate"])}</select></label><label>Readiness<select name="readinessBand">{options(["blocked", "evidence_pending", "technical_ready_not_approved"])}</select></label></>}
          {module === "data_mappings" && <><label>Mapping reference<input name="mappingReference" required maxLength={160} /></label><label>Source<select name="sourceResource">{options(["patient", "appointment", "encounter", "observation", "diagnostic_report", "medication", "document_reference"])}</select></label><label>Target<select name="targetResource">{options(["patient", "appointment", "encounter", "observation", "diagnostic_report", "medication", "document_reference"])}</select></label><label>Terminology<select name="terminologyState">{options(["not_mapped", "draft_crosswalk", "reviewed_crosswalk"])}</select></label><label>Validation<select name="validationBand">{options(["not_run", "synthetic_pass", "exceptions_present"])}</select></label></>}
          {module === "migration_rehearsals" && <><label>Migration reference<input name="migrationReference" required maxLength={160} /></label><label>Source class<select name="sourceClass">{options(["synthetic_bundle", "deidentified_fixture", "partner_export_reference"])}</select></label><label>Record band<select name="recordBand">{options(["under_100", "100_to_1000", "over_1000"])}</select></label><label>Validation scope<select name="validationScope">{options(["schema_only", "schema_and_referential", "full_synthetic_reconciliation"])}</select></label><label>Rollback<select name="rollbackState">{options(["not_defined", "drafted", "rehearsed_synthetic"])}</select></label></>}
          {module === "integration_incidents" && <><label>Incident reference<input name="incidentReference" required maxLength={160} /></label><label>Connection reference<input name="connectionReference" required maxLength={160} /></label><label>Severity<select name="severityBand">{options(["low", "medium", "high", "critical"])}</select></label><label>Symptom<select name="symptomCode">{options(["availability", "latency", "mapping_error", "duplicate_data", "missing_data", "authorization_failure"])}</select></label><label>Containment<select name="containmentState">{options(["recorded", "manual_containment", "monitoring"])}</select></label></>}
          <button disabled={busy}>{busy ? (arabic ? "جارٍ الحفظ…" : "Saving…") : (arabic ? "حفظ المسودة" : "Save draft")}</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><small>{arabic ? "الأدلة التشغيلية" : "OPERATIONAL EVIDENCE"}</small><h2>{arabic ? current.ar : current.en}</h2></div><span>{recordCount}</span></div><p>{data?.notice}</p>
          {!recordCount ? <div className={styles.empty}><b>{arabic ? "لا توجد سجلات بعد" : "No records yet"}</b><span>{arabic ? "ستظهر مسودات الأدلة هنا." : "Draft evidence will appear here."}</span></div> : <div className={styles.list}>{data?.records.map((row) => <article key={String(row.id)}><div className={styles.cardTop}><b>{recordName(row)}</b><span>{label(String(row.status))}</span></div><p>{recordDetails(row)}</p>{row.status !== "archived" && <button disabled={busy} onClick={() => void send({ action: "archive", recordId: row.id, version: row.version })}>{arabic ? "أرشفة" : "Archive"}</button>}</article>)}</div>}
        </section>
      </div>
    </div></QivayaWorkspace>
  </main>;
}
