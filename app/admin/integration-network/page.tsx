"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Proposal = {
  id: string;
  directionCode: string;
  environmentCode: string;
  transportProfile: string;
  sourceClass: string;
  destinationClass: string;
  purposeCode: string;
  accessWindow: string;
  evidenceState: string;
  status: string;
  version: number;
};
type D = { proposals: Proposal[]; notice: string };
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
      const r = await fetch("/api/admin/integration-network", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load network governance");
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
      const r = await fetch("/api/admin/integration-network", {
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
          ? "حوكمة حدود شبكة التكامل"
          : "Integration network boundary governance"
      }
      description={
        ar
          ? "مقترحات دخول وخروج بمراجعة مستقلة دون تعديل جدار الحماية أو التوجيه."
          : "Independently reviewed ingress and egress proposals without changing firewall or routing."
      }
      eyebrow="INTEGRATION NETWORK CONTROL"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا تدخل عنوان شبكة أو بيانات اعتماد"
            : "Never enter an address, hostname, or credential"}
        </b>
        <span>
          {ar
            ? "لا تغييرات على جدار الحماية أو DNS أو المسارات أو الأنفاق ولا اتصال خارجي."
            : "No firewall, DNS, route, tunnel, VPN, private-link, or external-system changes."}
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
            <h2>{ar ? "مقترح حد الشبكة" : "Boundary proposal"}</h2>
          </div>
          <label>
            Opaque inventory reference
            <input
              name="boundaryReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Direction
            <select name="directionCode">
              {o(["ingress", "egress", "bidirectional_review"])}
            </select>
          </label>
          <label>
            Environment
            <select name="environmentCode">
              {o(["sandbox", "uat", "production_candidate"])}
            </select>
          </label>
          <label>
            Transport profile
            <select name="transportProfile">
              {o([
                "https_443",
                "mtls_443",
                "sftp_22",
                "vpn_profile_review",
                "private_link_review",
              ])}
            </select>
          </label>
          <label>
            Source class
            <select name="sourceClass">
              {o([
                "reyati_edge",
                "reyati_worker",
                "partner_edge",
                "managed_service",
                "unknown_review",
              ])}
            </select>
          </label>
          <label>
            Destination class
            <select name="destinationClass">
              {o([
                "reyati_api",
                "reyati_callback",
                "partner_api",
                "partner_sftp",
                "managed_service",
              ])}
            </select>
          </label>
          <label>
            Purpose
            <select name="purposeCode">
              {o([
                "clinical_exchange",
                "eligibility_exchange",
                "payment_reference",
                "notification_callback",
                "operations_support",
              ])}
            </select>
          </label>
          <label>
            Access window
            <select name="accessWindow">
              {o([
                "temporary_24_hours",
                "temporary_7_days",
                "pilot_window",
                "standing_review_90_days",
              ])}
            </select>
          </label>
          <label>
            Evidence
            <select name="evidenceState">
              {o(["not_started", "partial", "complete_not_applied"])}
            </select>
          </label>
          <button disabled={busy}>Create proposal</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{ar ? "حدود الشبكة" : "Network boundaries"}</h2>
            <span>{data?.proposals.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.proposals.length ? (
            <div className={styles.empty}>
              <b>No proposals yet</b>
              <span>Create an evidence-only boundary proposal.</span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.proposals.map((p) => (
                <article key={p.id}>
                  <div className={styles.cardTop}>
                    <b>
                      {p.directionCode.replaceAll("_", " ")} ·{" "}
                      {p.transportProfile.replaceAll("_", " ")}
                    </b>
                    <span>{p.status}</span>
                  </div>
                  <p>
                    {p.environmentCode} · {p.sourceClass.replaceAll("_", " ")} →{" "}
                    {p.destinationClass.replaceAll("_", " ")} ·{" "}
                    {p.purposeCode.replaceAll("_", " ")} ·{" "}
                    {p.accessWindow.replaceAll("_", " ")}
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
