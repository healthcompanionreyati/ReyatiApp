"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Profile = {
  id: string;
  consumerClass: string;
  endpointClass: string;
  requestRateBand: string;
  burstBand: string;
  retryPolicy: string;
  circuitBreakerProfile: string;
  quotaPeriod: string;
  abuseResponse: string;
  evidenceState: string;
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
      const r = await fetch("/api/admin/integration-traffic", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load traffic governance");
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
      const r = await fetch("/api/admin/integration-traffic", {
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
          ? "حوكمة حركة التكامل ومنع الإساءة"
          : "Integration traffic and abuse governance"
      }
      description={
        ar
          ? "ملفات حدود وإعادة المحاولة وقواطع الدائرة بمراجعة مستقلة دون تغيير المرور."
          : "Rate, retry, circuit-breaker, and quota profiles with independent review and no traffic changes."
      }
      eyebrow="TRAFFIC AND ABUSE CONTROL"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا تدخل هوية عميل أو نقطة نهاية"
            : "Never enter a client identity or endpoint"}
        </b>
        <span>
          {ar
            ? "لا خنق أو حظر أو توجيه أو تنبيه أو اتصال خارجي."
            : "No request throttling, client blocking, route mutation, alert delivery, or external contact."}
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
            <h2>{ar ? "ملف التحكم" : "Traffic profile"}</h2>
          </div>
          <label>
            Opaque profile reference
            <input
              name="profileReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Consumer class
            <select name="consumerClass">
              {o([
                "patient_application",
                "provider_application",
                "trusted_partner",
                "internal_service",
                "unknown_consumer_review",
              ])}
            </select>
          </label>
          <label>
            Endpoint class
            <select name="endpointClass">
              {o([
                "read_api",
                "write_api",
                "webhook_receiver",
                "file_exchange",
                "authentication_boundary",
              ])}
            </select>
          </label>
          <label>
            Request rate
            <select name="requestRateBand">
              {o([
                "very_low_under_10_min",
                "low_under_60_min",
                "standard_under_600_min",
                "high_review_required",
              ])}
            </select>
          </label>
          <label>
            Burst
            <select name="burstBand">
              {o(["none", "small_5", "medium_20", "controlled_100"])}
            </select>
          </label>
          <label>
            Retry policy
            <select name="retryPolicy">
              {o([
                "no_retry",
                "bounded_exponential_3",
                "bounded_exponential_5",
                "partner_managed_review",
              ])}
            </select>
          </label>
          <label>
            Circuit breaker
            <select name="circuitBreakerProfile">
              {o([
                "fail_closed",
                "open_after_5_failures",
                "open_after_10_failures",
                "manual_review_only",
              ])}
            </select>
          </label>
          <label>
            Quota period
            <select name="quotaPeriod">
              {o(["per_minute", "per_hour", "per_day", "pilot_window"])}
            </select>
          </label>
          <label>
            Abuse response
            <select name="abuseResponse">
              {o([
                "observe_only",
                "challenge_review",
                "temporary_hold_review",
                "security_escalation_review",
              ])}
            </select>
          </label>
          <label>
            Evidence
            <select name="evidenceState">
              {o(["not_started", "partial", "complete_not_applied"])}
            </select>
          </label>
          <button disabled={busy}>Create profile</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "ملفات المرور" : "Traffic profiles"}</h2>
            <span>{data?.profiles.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.profiles.length ? (
            <div className={styles.empty}>
              <b>No profiles yet</b>
              <span>Create an evidence-only traffic profile.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.profiles.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>
                      {p.consumerClass.replaceAll("_", " ")} ·{" "}
                      {p.endpointClass.replaceAll("_", " ")}
                    </b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.requestRateBand.replaceAll("_", " ")} ·{" "}
                    {p.burstBand.replaceAll("_", " ")} ·{" "}
                    {p.retryPolicy.replaceAll("_", " ")} ·{" "}
                    {p.circuitBreakerProfile.replaceAll("_", " ")} ·{" "}
                    {p.quotaPeriod.replaceAll("_", " ")} ·{" "}
                    {p.abuseResponse.replaceAll("_", " ")}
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
