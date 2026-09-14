"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Profile = {
  id: string;
  dependencyClass: string;
  criticalityBand: string;
  healthSignalProfile: string;
  timeoutBand: string;
  failureThreshold: string;
  fallbackMode: string;
  recoveryObjective: string;
  recoveryEvidence: string;
  status: string;
  version: number;
};
type D = { profiles: Profile[]; notice: string };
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
      const r = await fetch("/api/admin/integration-resilience", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load resilience governance");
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
      const r = await fetch("/api/admin/integration-resilience", {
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
          ? "حوكمة مرونة التكامل والتحويل الاحتياطي"
          : "Integration resilience and failover governance"
      }
      description={
        ar
          ? "ملفات استمرارية وإشارات صحة وأهداف تعافٍ بمراجعة مستقلة دون تغيير الخدمات."
          : "Continuity, health-signal, and recovery-objective profiles with independent review and no service changes."
      }
      eyebrow="INTEGRATION CONTINUITY CONTROL"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا تدخل نقطة نهاية أو معلومات اتصال"
            : "Never enter an endpoint or contact detail"}
        </b>
        <span>
          {ar
            ? "لا فحص صحة أو تحويل مرور أو تبديل احتياطي أو تنبيه أو اتصال خارجي."
            : "No health probes, traffic rerouting, failover execution, responder paging, or external contact."}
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
            <h2>{ar ? "ملف الاستمرارية" : "Resilience profile"}</h2>
          </div>
          <label>
            Opaque dependency reference
            <input
              name="dependencyReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Dependency class
            <select name="dependencyClass">
              {o([
                "clinical_api",
                "identity_service",
                "payment_reference_service",
                "notification_service",
                "file_exchange",
                "partner_callback",
              ])}
            </select>
          </label>
          <label>
            Criticality
            <select name="criticalityBand">
              {o([
                "tier_0_patient_safety",
                "tier_1_critical",
                "tier_2_important",
                "tier_3_standard",
              ])}
            </select>
          </label>
          <label>
            Health signal
            <select name="healthSignalProfile">
              {o([
                "synthetic_probe_review",
                "passive_error_rate",
                "heartbeat_review",
                "manual_partner_confirmation",
              ])}
            </select>
          </label>
          <label>
            Timeout
            <select name="timeoutBand">
              {o([
                "under_2_seconds",
                "2_to_5_seconds",
                "5_to_15_seconds",
                "batch_window",
              ])}
            </select>
          </label>
          <label>
            Failure threshold
            <select name="failureThreshold">
              {o([
                "single_failure_review",
                "three_consecutive",
                "five_in_window",
                "manual_declaration",
              ])}
            </select>
          </label>
          <label>
            Fallback mode
            <select name="fallbackMode">
              {o([
                "fail_closed",
                "read_only_degrade",
                "queued_retry",
                "manual_alternate_path",
                "no_fallback_review",
              ])}
            </select>
          </label>
          <label>
            Recovery objective
            <select name="recoveryObjective">
              {o([
                "rto_under_15_minutes",
                "rto_under_1_hour",
                "rto_under_4_hours",
                "next_business_day",
              ])}
            </select>
          </label>
          <label>
            Recovery evidence
            <select name="recoveryEvidence">
              {o([
                "not_started",
                "partial",
                "synthetic_rehearsed",
                "complete_not_activated",
              ])}
            </select>
          </label>
          <button disabled={busy}>Create profile</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "ملفات المرونة" : "Resilience profiles"}</h2>
            <span>{data?.profiles.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.profiles.length ? (
            <div className={styles.empty}>
              <b>No profiles yet</b>
              <span>Create an evidence-only resilience profile.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.profiles.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>{p.dependencyClass.replaceAll("_", " ")}</b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.criticalityBand.replaceAll("_", " ")} ·{" "}
                    {p.healthSignalProfile.replaceAll("_", " ")} ·{" "}
                    {p.timeoutBand.replaceAll("_", " ")} ·{" "}
                    {p.failureThreshold.replaceAll("_", " ")} ·{" "}
                    {p.fallbackMode.replaceAll("_", " ")} ·{" "}
                    {p.recoveryObjective.replaceAll("_", " ")}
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
