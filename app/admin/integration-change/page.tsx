"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type P = {
  id: string;
  changeClass: string;
  impactBand: string;
  windowProfile: string;
  validationPlan: string;
  rollbackReadiness: string;
  partnerReadiness: string;
  communicationState: string;
  evidenceState: string;
  status: string;
  version: number;
};
type D = { proposals: P[]; notice: string };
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
      const r = await fetch("/api/admin/integration-change", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load change governance");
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
      const r = await fetch("/api/admin/integration-change", {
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
          ? "حوكمة تغيير التكامل ونوافذ الإصدار"
          : "Integration change and release-window governance"
      }
      description={
        ar
          ? "نطاق وأثر وتحقق وتراجع بمراجعة مستقلة دون تنفيذ أي تغيير."
          : "Scope, impact, validation, and rollback evidence with independent review and no change execution."
      }
      eyebrow="INTEGRATION CHANGE CONTROL"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا تدخل رمزاً أو إعدادات"
            : "Never enter code or configuration"}
        </b>
        <span>
          {ar
            ? "لا نشر أو تعديل إعدادات أو فتح صيانة أو إرسال إشعارات أو اتصال خارجي."
            : "No deployment, configuration mutation, maintenance-window activation, notice delivery, or external contact."}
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
            <h2>{ar ? "مقترح تغيير" : "Change proposal"}</h2>
          </div>
          <label>
            Opaque change reference
            <input
              name="changeReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Change class
            <select name="changeClass">
              {o([
                "contract_compatible",
                "mapping_change",
                "network_change",
                "credential_rotation",
                "partner_configuration",
                "breaking_change_review",
              ])}
            </select>
          </label>
          <label>
            Impact
            <select name="impactBand">
              {o([
                "low_no_runtime_impact",
                "medium_bounded_consumer",
                "high_multi_consumer",
                "critical_patient_safety_review",
              ])}
            </select>
          </label>
          <label>
            Window
            <select name="windowProfile">
              {o([
                "business_hours_observed",
                "off_peak_window",
                "partner_coordinated_window",
                "emergency_window_review",
              ])}
            </select>
          </label>
          <label>
            Validation
            <select name="validationPlan">
              {o([
                "automated_contract_suite",
                "synthetic_end_to_end",
                "partner_sandbox_acceptance",
                "manual_evidence_review",
              ])}
            </select>
          </label>
          <label>
            Rollback
            <select name="rollbackReadiness">
              {o([
                "not_defined",
                "drafted",
                "synthetic_rehearsed",
                "independently_verified",
              ])}
            </select>
          </label>
          <label>
            Partner readiness
            <select name="partnerReadiness">
              {o([
                "not_required",
                "not_contacted",
                "acknowledgement_pending",
                "evidence_complete",
              ])}
            </select>
          </label>
          <label>
            Communication
            <select name="communicationState">
              {o([
                "not_required",
                "draft_only",
                "reviewed_not_sent",
                "approved_not_sent",
              ])}
            </select>
          </label>
          <label>
            Evidence
            <select name="evidenceState">
              {o(["not_started", "partial", "complete_not_executed"])}
            </select>
          </label>
          <button disabled={busy}>Create proposal</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "مقترحات التغيير" : "Change proposals"}</h2>
            <span>{data?.proposals.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.proposals.length ? (
            <div className={styles.empty}>
              <b>No proposals yet</b>
              <span>Create an evidence-only change proposal.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.proposals.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>{p.changeClass.replaceAll("_", " ")}</b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.impactBand.replaceAll("_", " ")} ·{" "}
                    {p.windowProfile.replaceAll("_", " ")} ·{" "}
                    {p.validationPlan.replaceAll("_", " ")} ·{" "}
                    {p.rollbackReadiness.replaceAll("_", " ")} ·{" "}
                    {p.partnerReadiness.replaceAll("_", " ")} ·{" "}
                    {p.communicationState.replaceAll("_", " ")}
                  </p>
                  {p.status === "draft" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void send({
                          action: "submit",
                          proposalId: p.id,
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
                            proposalId: p.id,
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
                            proposalId: p.id,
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
