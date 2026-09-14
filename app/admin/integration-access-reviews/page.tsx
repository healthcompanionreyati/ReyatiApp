"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type P = {
  id: string;
  principalClass: string;
  scopeBand: string;
  ownerState: string;
  reviewCadence: string;
  reviewEvidence: string;
  expiryPosture: string;
  segregationState: string;
  anomalyReview: string;
  revocationReadiness: string;
  status: string;
  version: number;
};
type D = { reviews: P[]; notice: string };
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
      const r = await fetch("/api/admin/integration-access-reviews", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load access reviews");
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
      const r = await fetch("/api/admin/integration-access-reviews", {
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
          ? "إعادة اعتماد وصول التكامل ومراجعة الصلاحيات"
          : "Integration access recertification and privilege review"
      }
      description={
        ar
          ? "مراجعة الهوية والنطاق والمالك والانتهاء والفصل والاستعداد للإلغاء دون تغيير وصول فعلي."
          : "Identity, scope, owner, expiry, segregation, and revocation-readiness evidence with no runtime access change."
      }
      eyebrow="INTEGRATION ACCESS RECERTIFICATION"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا تدخل بيانات اعتماد أو رموزاً"
            : "Never enter credentials or tokens"}
        </b>
        <span>
          {ar
            ? "لا إصدار أو تغيير نطاق أو إلغاء وصول أو إنهاء جلسة أو اتصال خارجي."
            : "No credential issuance, scope mutation, access revocation, session termination, or external contact."}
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
            <h2>{ar ? "مراجعة وصول" : "Access review"}</h2>
          </div>
          <label>
            Opaque access reference
            <input
              name="accessReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Principal class
            <select name="principalClass">
              {o([
                "api_client",
                "webhook_signer",
                "partner_service",
                "operator_console",
                "automation_job",
                "emergency_account",
              ])}
            </select>
          </label>
          <label>
            Scope band
            <select name="scopeBand">
              {o([
                "metadata_only",
                "bounded_operational",
                "sensitive_operational",
                "clinical_exchange_review",
                "privileged_administration",
              ])}
            </select>
          </label>
          <label>
            Owner state
            <select name="ownerState">
              {o([
                "unassigned",
                "primary_owner_named",
                "primary_and_backup_named",
                "owner_recency_verified",
              ])}
            </select>
          </label>
          <label>
            Cadence
            <select name="reviewCadence">
              {o([
                "monthly",
                "quarterly",
                "semiannual",
                "annual",
                "event_triggered",
              ])}
            </select>
          </label>
          <label>
            Evidence
            <select name="reviewEvidence">
              {o([
                "not_started",
                "inventory_confirmed",
                "scope_justification_reviewed",
                "usage_evidence_reviewed",
                "independently_recertified",
              ])}
            </select>
          </label>
          <label>
            Expiry
            <select name="expiryPosture">
              {o([
                "no_expiry_review",
                "expiry_defined",
                "renewal_window_defined",
                "expired_review_required",
              ])}
            </select>
          </label>
          <label>
            Segregation
            <select name="segregationState">
              {o([
                "not_assessed",
                "maker_checker_mapped",
                "admin_boundary_reviewed",
                "independently_verified",
              ])}
            </select>
          </label>
          <label>
            Anomaly review
            <select name="anomalyReview">
              {o([
                "not_assessed",
                "usage_baseline_drafted",
                "synthetic_exception_tested",
                "independently_reviewed",
              ])}
            </select>
          </label>
          <label>
            Revocation readiness
            <select name="revocationReadiness">
              {o([
                "not_defined",
                "runbook_drafted",
                "dependency_impact_mapped",
                "synthetic_rehearsed",
                "independently_verified",
              ])}
            </select>
          </label>
          <button disabled={busy}>Create review</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "مراجعات الوصول" : "Access reviews"}</h2>
            <span>{data?.reviews.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.reviews.length ? (
            <div className={styles.empty}>
              <b>No reviews yet</b>
              <span>Create an evidence-only recertification review.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.reviews.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>{p.principalClass.replaceAll("_", " ")}</b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.scopeBand.replaceAll("_", " ")} ·{" "}
                    {p.ownerState.replaceAll("_", " ")} ·{" "}
                    {p.reviewCadence.replaceAll("_", " ")} ·{" "}
                    {p.reviewEvidence.replaceAll("_", " ")} ·{" "}
                    {p.expiryPosture.replaceAll("_", " ")} ·{" "}
                    {p.segregationState.replaceAll("_", " ")} ·{" "}
                    {p.revocationReadiness.replaceAll("_", " ")}
                  </p>
                  {p.status === "draft" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void send({
                          action: "submit",
                          reviewId: p.id,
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
                            decisionCode: "recertified_evidence",
                            reviewId: p.id,
                            version: p.version,
                          })
                        }
                      >
                        Recertify evidence
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void send({
                            action: "review",
                            decisionCode: "returned",
                            reviewId: p.id,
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
