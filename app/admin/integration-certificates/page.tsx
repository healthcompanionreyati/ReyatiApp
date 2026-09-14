"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Asset = {
  id: string;
  purposeCode: string;
  environmentCode: string;
  issuerClass: string;
  custodyModel: string;
  expiryBand: string;
  revocationCheckState: string;
  status: string;
  version: number;
};
type Plan = {
  id: string;
  certificateAssetId: string;
  renewalReason: string;
  targetWindow: string;
  validationProfile: string;
  cutoverStrategy: string;
  rollbackEvidence: string;
  partnerReadiness: string;
  status: string;
  version: number;
};
type D = { assets: Asset[]; plans: Plan[]; notice: string };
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
      const r = await fetch("/api/admin/integration-certificates", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load certificate governance");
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
      const r = await fetch("/api/admin/integration-certificates", {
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
  async function submit(e: FormEvent<HTMLFormElement>, action: string) {
    e.preventDefault();
    const f = e.currentTarget;
    await send({ action, ...Object.fromEntries(new FormData(f).entries()) });
    f.reset();
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "حوكمة الشهادات والثقة" : "Certificate and trust governance"}
      description={
        ar
          ? "سجل بصمات وخطط تجديد بمراجعة مستقلة دون مفاتيح خاصة أو تغيير للاتصالات."
          : "Fingerprint inventory and independently reviewed renewal plans without private keys or connection changes."
      }
      eyebrow="CERTIFICATE TRUST CONTROL"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا ترفع شهادة أو مفتاحاً خاصاً"
            : "Never upload certificate or private-key material"}
        </b>
        <span>
          {ar
            ? "لا يتم تعديل مخزن الثقة أو الاتصال بجهة إصدار أو شريك أو تنفيذ الإلغاء."
            : "No certificate file, private key, trust-store mutation, revocation call, issuance, or external contact."}
        </span>
      </section>
      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => void load()}>Retry</button>
        </div>
      )}
      <div className={styles.grid}>
        <form
          className={styles.panel}
          onSubmit={(e) => void submit(e, "register_certificate")}
        >
          <div className={styles.panelHead}>
            <h2>{ar ? "تسجيل البصمة" : "Register fingerprint"}</h2>
          </div>
          <label>
            Public fingerprint reference
            <input
              name="fingerprint"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Purpose
            <select name="purposeCode">
              {o([
                "mtls_client",
                "mtls_server",
                "webhook_signing",
                "document_signing",
                "partner_trust_anchor",
              ])}
            </select>
          </label>
          <label>
            Environment
            <select name="environmentCode">
              {o(["sandbox", "uat", "production_candidate"])}
            </select>
          </label>
          <label>
            Issuer class
            <select name="issuerClass">
              {o([
                "public_ca",
                "private_ca",
                "partner_ca",
                "self_signed_review",
              ])}
            </select>
          </label>
          <label>
            Custody model
            <select name="custodyModel">
              {o([
                "managed_certificate_service",
                "hardware_backed",
                "partner_managed",
                "not_yet_selected",
              ])}
            </select>
          </label>
          <label>
            Expiry band
            <select name="expiryBand">
              {o([
                "over_180_days",
                "91_to_180_days",
                "31_to_90_days",
                "within_30_days",
                "expired_review",
              ])}
            </select>
          </label>
          <label>
            Revocation evidence
            <select name="revocationCheckState">
              {o([
                "not_checked",
                "evidence_current",
                "evidence_stale",
                "not_applicable",
              ])}
            </select>
          </label>
          <button disabled={busy}>Register metadata</button>
        </form>
        <form
          className={styles.panel}
          onSubmit={(e) => void submit(e, "create_renewal")}
        >
          <div className={styles.panelHead}>
            <h2>{ar ? "خطة التجديد" : "Renewal plan"}</h2>
          </div>
          <label>
            Certificate
            <select name="certificateAssetId" required>
              <option value="">Select certificate</option>
              {data?.assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.purposeCode} · {a.environmentCode} · {a.expiryBand}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reason
            <select name="renewalReason">
              {o([
                "scheduled_renewal",
                "expiry_risk",
                "issuer_change",
                "algorithm_upgrade",
                "suspected_compromise",
                "partner_requested",
              ])}
            </select>
          </label>
          <label>
            Target window
            <select name="targetWindow">
              {o([
                "within_4_hours",
                "within_24_hours",
                "within_30_days",
                "scheduled_window",
              ])}
            </select>
          </label>
          <label>
            Validation profile
            <select name="validationProfile">
              {o([
                "hostname_and_chain",
                "mutual_tls",
                "signature_only",
                "trust_anchor_review",
              ])}
            </select>
          </label>
          <label>
            Cutover strategy
            <select name="cutoverStrategy">
              {o([
                "overlap_window",
                "atomic_cutover_plan",
                "partner_coordinated",
                "emergency_replacement",
              ])}
            </select>
          </label>
          <label>
            Rollback evidence
            <select name="rollbackEvidence">
              {o(["not_defined", "drafted", "synthetic_rehearsed"])}
            </select>
          </label>
          <label>
            Partner readiness
            <select name="partnerReadiness">
              {o([
                "not_required",
                "not_contacted",
                "evidence_pending",
                "evidence_complete",
              ])}
            </select>
          </label>
          <button disabled={busy || !data?.assets.length}>
            Create renewal plan
          </button>
        </form>
      </div>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>{ar ? "الشهادات المسجلة" : "Recorded certificates"}</h2>
          <span>{data?.assets.length ?? 0}</span>
        </div>
        <p>{data?.notice}</p>
        {!data?.assets.length ? (
          <div className={styles.empty}>
            <b>No certificate metadata yet</b>
            <span>Register a public fingerprint reference to begin.</span>
          </div>
        ) : (
          <div className={styles.list}>
            {data.assets.map((a) => (
              <article key={a.id}>
                <div className={styles.cardTop}>
                  <b>{a.purposeCode.replaceAll("_", " ")}</b>
                  <span>{a.expiryBand.replaceAll("_", " ")}</span>
                </div>
                <p>
                  {a.environmentCode} · {a.issuerClass.replaceAll("_", " ")} ·{" "}
                  {a.custodyModel.replaceAll("_", " ")} ·{" "}
                  {a.revocationCheckState.replaceAll("_", " ")}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>{ar ? "خطط التجديد" : "Renewal plans"}</h2>
          <span>{data?.plans.length ?? 0}</span>
        </div>
        {!data?.plans.length ? (
          <div className={styles.empty}>
            <b>No plans yet</b>
            <span>Evidence-only renewal plans appear here.</span>
          </div>
        ) : (
          <div className={styles.list}>
            {data.plans.map((p) => (
              <article key={p.id}>
                <div className={styles.cardTop}>
                  <b>{p.renewalReason.replaceAll("_", " ")}</b>
                  <span>{p.status}</span>
                </div>
                <p>
                  {p.targetWindow.replaceAll("_", " ")} ·{" "}
                  {p.validationProfile.replaceAll("_", " ")} ·{" "}
                  {p.cutoverStrategy.replaceAll("_", " ")} ·{" "}
                  {p.partnerReadiness.replaceAll("_", " ")}
                </p>
                {p.status === "draft" && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void send({
                        action: "submit",
                        planId: p.id,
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
                          planId: p.id,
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
                          planId: p.id,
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
    </AdminOperationsWorkspace>
  );
}
