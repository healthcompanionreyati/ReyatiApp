"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type P = {
  id: string;
  signalClass: string;
  coverageBand: string;
  correlationProfile: string;
  redactionState: string;
  retentionProfile: string;
  alertOwnership: string;
  thresholdEvidence: string;
  dashboardEvidence: string;
  runbookReadiness: string;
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
      const r = await fetch("/api/admin/integration-observability", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load observability governance");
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
      const r = await fetch("/api/admin/integration-observability", {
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
          ? "حوكمة مراقبة التكامل والتتبع"
          : "Integration observability and trace governance"
      }
      description={
        ar
          ? "تغطية وإخفاء واحتفاظ وملكية تنبيهات بمراجعة مستقلة دون جمع بيانات حقيقية."
          : "Coverage, redaction, retention, and alert ownership evidence with independent review and no live collection."
      }
      eyebrow="INTEGRATION OBSERVABILITY CONTROL"
    >
      <section className={styles.boundary}>
        <b>{ar ? "لا تدخل سجلات أو حمولات" : "Never enter logs or payloads"}</b>
        <span>
          {ar
            ? "لا جمع قياس عن بعد أو فحص حمولة أو تصدير أو تنبيه آلي أو اتصال خارجي."
            : "No telemetry collection, payload inspection, export, automated alert delivery, or external contact."}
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
            <h2>{ar ? "ملف مراقبة" : "Observability profile"}</h2>
          </div>
          <label>
            Opaque signal reference
            <input
              name="signalReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Signal class
            <select name="signalClass">
              {o([
                "availability_signal",
                "latency_signal",
                "error_signal",
                "reconciliation_signal",
                "security_signal",
                "data_quality_signal",
              ])}
            </select>
          </label>
          <label>
            Coverage
            <select name="coverageBand">
              {o([
                "inventory_only",
                "partial_evidence",
                "synthetic_coverage",
                "independently_reviewed",
              ])}
            </select>
          </label>
          <label>
            Correlation
            <select name="correlationProfile">
              {o([
                "not_defined",
                "opaque_request_reference",
                "trace_context_draft",
                "synthetic_correlation_verified",
              ])}
            </select>
          </label>
          <label>
            Redaction
            <select name="redactionState">
              {o([
                "not_assessed",
                "field_inventory_complete",
                "synthetic_redaction_verified",
                "independently_reviewed",
              ])}
            </select>
          </label>
          <label>
            Retention
            <select name="retentionProfile">
              {o([
                "not_defined",
                "short_operational_window",
                "approved_schedule_referenced",
                "deletion_evidence_reviewed",
              ])}
            </select>
          </label>
          <label>
            Alert ownership
            <select name="alertOwnership">
              {o([
                "unassigned",
                "primary_owner_named",
                "primary_and_backup_named",
                "independent_escalation_reviewed",
              ])}
            </select>
          </label>
          <label>
            Threshold evidence
            <select name="thresholdEvidence">
              {o([
                "not_defined",
                "drafted",
                "synthetic_tested",
                "independently_reviewed",
              ])}
            </select>
          </label>
          <label>
            Dashboard evidence
            <select name="dashboardEvidence">
              {o([
                "not_started",
                "draft_only",
                "synthetic_evidence_complete",
                "independently_reviewed",
              ])}
            </select>
          </label>
          <label>
            Runbook
            <select name="runbookReadiness">
              {o([
                "not_defined",
                "drafted",
                "synthetic_rehearsed",
                "independently_verified",
              ])}
            </select>
          </label>
          <button disabled={busy}>Create profile</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "ملفات المراقبة" : "Observability profiles"}</h2>
            <span>{data?.profiles.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.profiles.length ? (
            <div className={styles.empty}>
              <b>No profiles yet</b>
              <span>Create an evidence-only signal profile.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.profiles.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>{p.signalClass.replaceAll("_", " ")}</b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.coverageBand.replaceAll("_", " ")} ·{" "}
                    {p.correlationProfile.replaceAll("_", " ")} ·{" "}
                    {p.redactionState.replaceAll("_", " ")} ·{" "}
                    {p.retentionProfile.replaceAll("_", " ")} ·{" "}
                    {p.alertOwnership.replaceAll("_", " ")} ·{" "}
                    {p.runbookReadiness.replaceAll("_", " ")}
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
