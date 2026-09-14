"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type P = {
  id: string;
  dataClass: string;
  residencyZone: string;
  transferBasis: string;
  processorEvidence: string;
  encryptionPosture: string;
  minimizationState: string;
  retentionAlignment: string;
  legalReview: string;
  exitReadiness: string;
  status: string;
  version: number;
};
type D = { profiles: P[]; notice: string };
const o = (a: string[]) =>
  a.map((v) => (
    <option key={v} value={v}>
      {v.replaceAll("_", " ")}
    </option>
  ));
export default function Page() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<D | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/integration-residency", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load residency governance");
      setData(p.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function send(b: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/integration-residency", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(b),
        }),
        p = (await r.json().catch(() => ({}))) as { message?: string };
      if (!r.ok) throw Error(p.message ?? "Unable to save");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    await send({
      action: "create",
      ...Object.fromEntries(new FormData(f).entries()),
    });
    f.reset();
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "حوكمة إقامة بيانات التكامل ونقلها"
          : "Integration data residency and transfer governance"
      }
      description={
        ar
          ? "تصنيف وإقامة وأساس نقل ومعالجة وتشفير واحتفاظ بمراجعة مستقلة دون نقل بيانات."
          : "Classification, residency, transfer basis, processor, encryption, and retention evidence with no data movement."
      }
      eyebrow="INTEGRATION RESIDENCY CONTROL"
    >
      <section className={styles.boundary}>
        <b>
          {ar ? "لا تدخل حمولات أو سجلات" : "Never enter payloads or records"}
        </b>
        <span>
          {ar
            ? "لا تصدير أو نقل عبر الحدود أو فحص حمولة أو تغيير موقع تخزين أو اتصال بمعالج."
            : "No export, cross-border transfer, payload inspection, storage-location change, or processor contact."}
        </span>
      </section>
      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => void load()}>Retry</button>
        </div>
      )}
      <div className={styles.grid}>
        <form className={styles.panel} onSubmit={(e) => void submit(e)}>
          <div className={styles.panelHead}>
            <h2>{ar ? "ملف إقامة" : "Residency profile"}</h2>
          </div>
          <label>
            Opaque flow reference
            <input
              name="flowReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Data class
            <select name="dataClass">
              {o([
                "operational_metadata",
                "account_identity",
                "appointment_context",
                "clinical_exchange",
                "financial_reference",
                "security_audit",
              ])}
            </select>
          </label>
          <label>
            Residency zone
            <select name="residencyZone">
              {o([
                "qatar_only_intent",
                "regional_approved_intent",
                "multi_region_review",
                "location_unconfirmed",
              ])}
            </select>
          </label>
          <label>
            Transfer basis
            <select name="transferBasis">
              {o([
                "not_applicable",
                "contract_review_required",
                "explicit_consent_review",
                "legal_basis_documented",
                "prohibited_pending_review",
              ])}
            </select>
          </label>
          <label>
            Processor evidence
            <select name="processorEvidence">
              {o([
                "not_applicable",
                "inventory_only",
                "dpa_referenced",
                "subprocessor_reviewed",
                "exit_terms_reviewed",
              ])}
            </select>
          </label>
          <label>
            Encryption
            <select name="encryptionPosture">
              {o([
                "not_assessed",
                "in_transit_profiled",
                "at_rest_profiled",
                "both_profiles_reviewed",
              ])}
            </select>
          </label>
          <label>
            Minimization
            <select name="minimizationState">
              {o([
                "not_assessed",
                "field_inventory_complete",
                "minimum_necessary_mapped",
                "synthetic_validation_complete",
              ])}
            </select>
          </label>
          <label>
            Retention
            <select name="retentionAlignment">
              {o([
                "not_assessed",
                "schedule_referenced",
                "processor_schedule_aligned",
                "deletion_evidence_reviewed",
              ])}
            </select>
          </label>
          <label>
            Legal review
            <select name="legalReview">
              {o([
                "not_started",
                "privacy_review_pending",
                "legal_review_pending",
                "independently_reviewed",
              ])}
            </select>
          </label>
          <label>
            Exit readiness
            <select name="exitReadiness">
              {o([
                "not_defined",
                "export_plan_drafted",
                "deletion_plan_drafted",
                "synthetic_exit_rehearsed",
              ])}
            </select>
          </label>
          <button disabled={busy}>Create profile</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "ملفات الإقامة" : "Residency profiles"}</h2>
            <span>{data?.profiles.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.profiles.length ? (
            <div className={styles.empty}>
              <b>No profiles yet</b>
              <span>Create an evidence-only residency profile.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.profiles.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>{p.dataClass.replaceAll("_", " ")}</b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.residencyZone.replaceAll("_", " ")} ·{" "}
                    {p.transferBasis.replaceAll("_", " ")} ·{" "}
                    {p.processorEvidence.replaceAll("_", " ")} ·{" "}
                    {p.encryptionPosture.replaceAll("_", " ")} ·{" "}
                    {p.minimizationState.replaceAll("_", " ")} ·{" "}
                    {p.retentionAlignment.replaceAll("_", " ")} ·{" "}
                    {p.legalReview.replaceAll("_", " ")}
                  </p>
                  {p.status === "draft" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void send({
                          action: "submit",
                          profileId: p.id,
                          version: p.version,
                        })
                      }
                    >
                      Submit for review
                    </button>
                  )}
                  {p.status === "submitted" && (
                    <div>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void send({
                            action: "review",
                            decisionCode: "evidence_reviewed",
                            profileId: p.id,
                            version: p.version,
                          })
                        }
                      >
                        Review evidence
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void send({
                            action: "review",
                            decisionCode: "returned",
                            profileId: p.id,
                            version: p.version,
                          })
                        }
                      >
                        Return
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminOperationsWorkspace>
  );
}
