"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Asset = {
  id: string;
  category: string;
  environmentCode: string;
  custodyProvider: string;
  ownerRole: string;
  ageBand: string;
  status: string;
  version: number;
};
type Plan = {
  id: string;
  assetId: string;
  reasonCode: string;
  targetWindowBand: string;
  overlapStrategy: string;
  rollbackReadiness: string;
  evidenceState: string;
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
      const r = await fetch("/api/admin/integration-secrets", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as {
          data?: D;
          message?: string;
        };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load governance");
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
      const r = await fetch("/api/admin/integration-secrets", {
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
      title={
        ar
          ? "حوكمة الأسرار وتدوير المفاتيح"
          : "Secrets and key-rotation governance"
      }
      description={
        ar
          ? "سجل بيانات وصفية وخطط تدوير بمراجعة مستقلة دون قبول أو كشف أي أسرار."
          : "Metadata inventory and independently reviewed rotation plans without accepting or revealing any secret."
      }
      eyebrow="INTEGRATION SECURITY"
    >
      <section className={styles.boundary}>
        <b>
          {ar ? "لا تدخل بيانات اعتماد" : "Never enter credential material"}
        </b>
        <span>
          {ar
            ? "لا يتم تخزين الأسرار أو إصدارها أو تدويرها أو إلغاؤها أو الاتصال بأنظمة خارجية."
            : "No secret value, private key, token, password, certificate material, issuance, rotation, revocation, or external contact."}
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
          onSubmit={(e) => void submit(e, "register_asset")}
        >
          <div className={styles.panelHead}>
            <h2>{ar ? "تسجيل بيانات وصفية" : "Register metadata"}</h2>
          </div>
          <label>
            Opaque inventory reference
            <input
              name="secretReference"
              required
              maxLength={160}
              autoComplete="off"
            />
          </label>
          <label>
            Category
            <select name="category">
              {o([
                "api_client_secret",
                "webhook_signing_key",
                "mtls_certificate",
                "sftp_credential",
                "encryption_key_reference",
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
            Custody provider
            <select name="custodyProvider">
              {o([
                "cloud_managed_secret_store",
                "partner_managed",
                "hardware_backed_reference",
                "not_yet_selected",
              ])}
            </select>
          </label>
          <label>
            Owner role
            <select name="ownerRole">
              {o([
                "platform_security",
                "integration_operations",
                "partner_security",
              ])}
            </select>
          </label>
          <label>
            Age band
            <select name="ageBand">
              {o([
                "under_30_days",
                "30_to_90_days",
                "91_to_180_days",
                "over_180_days_review",
              ])}
            </select>
          </label>
          <button disabled={busy}>Register metadata</button>
        </form>
        <form
          className={styles.panel}
          onSubmit={(e) => void submit(e, "create_rotation")}
        >
          <div className={styles.panelHead}>
            <h2>{ar ? "خطة تدوير" : "Rotation plan"}</h2>
          </div>
          <label>
            Asset
            <select name="assetId" required>
              <option value="">Select asset</option>
              {data?.assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.category} · {a.environmentCode} · {a.ageBand}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reason
            <select name="reasonCode">
              {o([
                "scheduled_rotation",
                "personnel_change",
                "scope_change",
                "suspected_compromise",
                "partner_requested",
                "algorithm_upgrade",
              ])}
            </select>
          </label>
          <label>
            Target window
            <select name="targetWindowBand">
              {o([
                "within_4_hours",
                "within_24_hours",
                "within_7_days",
                "scheduled_window",
              ])}
            </select>
          </label>
          <label>
            Overlap strategy
            <select name="overlapStrategy">
              {o([
                "dual_credential_window",
                "atomic_cutover_plan",
                "partner_coordinated",
                "emergency_no_overlap",
              ])}
            </select>
          </label>
          <label>
            Rollback readiness
            <select name="rollbackReadiness">
              {o(["not_defined", "drafted", "synthetic_rehearsed"])}
            </select>
          </label>
          <label>
            Evidence
            <select name="evidenceState">
              {o(["not_started", "partial", "complete_not_executed"])}
            </select>
          </label>
          <button disabled={busy || !data?.assets.length}>Create plan</button>
        </form>
      </div>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>{ar ? "الأصول المسجلة" : "Recorded assets"}</h2>
          <span>{data?.assets.length ?? 0}</span>
        </div>
        <p>{data?.notice}</p>
        {!data?.assets.length ? (
          <div className={styles.empty}>
            <b>No metadata yet</b>
            <span>Register an opaque inventory reference to begin.</span>
          </div>
        ) : (
          <div className={styles.list}>
            {data.assets.map((a) => (
              <article key={a.id}>
                <div className={styles.cardTop}>
                  <b>{a.category.replaceAll("_", " ")}</b>
                  <span>{a.status}</span>
                </div>
                <p>
                  {a.environmentCode} · {a.custodyProvider.replaceAll("_", " ")}{" "}
                  · {a.ownerRole.replaceAll("_", " ")} ·{" "}
                  {a.ageBand.replaceAll("_", " ")}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2>{ar ? "خطط التدوير" : "Rotation plans"}</h2>
          <span>{data?.plans.length ?? 0}</span>
        </div>
        {!data?.plans.length ? (
          <div className={styles.empty}>
            <b>No plans yet</b>
            <span>Evidence-only rotation plans appear here.</span>
          </div>
        ) : (
          <div className={styles.list}>
            {data.plans.map((p) => (
              <article key={p.id}>
                <div className={styles.cardTop}>
                  <b>{p.reasonCode.replaceAll("_", " ")}</b>
                  <span>{p.status}</span>
                </div>
                <p>
                  {p.targetWindowBand.replaceAll("_", " ")} ·{" "}
                  {p.overlapStrategy.replaceAll("_", " ")} ·{" "}
                  {p.rollbackReadiness.replaceAll("_", " ")} ·{" "}
                  {p.evidenceState.replaceAll("_", " ")}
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
