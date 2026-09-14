"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/clinical-services.module.css";
type Policy = {
  id: string;
  patientName: string;
  planLabel: string;
  memberReference: string;
  status: string;
  eligibilityStatus: string;
  version: number;
};
type Req = {
  id: string;
  policyId: string;
  patientName: string;
  providerName: string;
  serviceCode: string;
  serviceLabel: string;
  providerNote: string;
  status: string;
  version: number;
};
type Data = {
  payer: { organizationName: string };
  policies: Policy[];
  requests: Req[];
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/partner/insurance", {
      cache: "no-store",
      ...init,
    }),
    p = await r.json();
  if (r.status === 401) {
    location.assign("/sign-in?redirect_url=/partner/insurance");
    throw new Error("Sign in required");
  }
  if (!r.ok)
    throw new Error(p.message || p.error || "Payer console is unavailable");
  return p.data as Data;
}
export default function PayerInsurance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(() => api().then(setData), []);
  useEffect(() => {
    queueMicrotask(() => void load().catch((e) => setError(e.message)));
  }, [load]);
  async function post(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setNotice(ar ? "تم حفظ القرار اليدوي." : "Manual decision saved.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update");
    } finally {
      setBusy(false);
    }
  }
  return (
    <OperationsWorkspace
      role="partner"
      arabic={ar}
      title={
        ar ? "قرارات بشرية قابلة للتتبع." : "Human decisions, fully traceable."
      }
      description={[
        data?.payer.organizationName || "Qivaya",
        " · ",
        ar
          ? "تحقق من الأهلية ثم قرر الطلب برمز سبب ونافذة صلاحية واضحة."
          : "Verify eligibility, then decide with a reason code and a clear validity window.",
      ].join("")}
      eyebrow={ar ? "مكتب قرار شركة التأمين" : "PAYER DECISION DESK"}
    >
      <section className={styles.body}>
        {error && <p className={styles.error}>{error}</p>}
        {notice && <p className={styles.notice}>{notice}</p>}
        <div className={styles.boundary}>
          {ar
            ? "لا يوجد اتصال خارجي أو قرار آلي أو معالجة مطالبات أو تحصيل أقساط."
            : "No external payer connection, automated decision, claim adjudication, or premium collection occurs here."}
        </div>
        <div className={styles.two}>
          <section className={styles.panel}>
            <h2>{ar ? "التحقق من الأهلية" : "Eligibility verification"}</h2>
            <div className={styles.list}>
              {data?.policies.map((p) => (
                <article className={styles.card} key={p.id}>
                  <header>
                    <div>
                      <small>{p.patientName}</small>
                      <h2>{p.planLabel}</h2>
                    </div>
                    <span
                      className={styles.pill}
                      data-tone={p.eligibilityStatus}
                    >
                      {p.eligibilityStatus.replaceAll("_", " ")}
                    </span>
                  </header>
                  <p className={styles.muted}>
                    {ar ? "مرجع العضو" : "Member reference"}:{" "}
                    {p.memberReference}
                  </p>
                  {p.status === "active" && (
                    <form
                      className={styles.form}
                      onSubmit={(e: FormEvent<HTMLFormElement>) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void post({
                          action: "verify_eligibility",
                          policyId: p.id,
                          version: p.version,
                          eligibilityStatus: f.get("status"),
                          reasonCode: f.get("reason"),
                        });
                      }}
                    >
                      <label>
                        {ar ? "النتيجة اليدوية" : "Manual result"}
                        <select name="status">
                          <option value="eligible">Eligible</option>
                          <option value="ineligible">Ineligible</option>
                        </select>
                      </label>
                      <label>
                        {ar ? "رمز السبب" : "Reason code"}
                        <input
                          name="reason"
                          placeholder="policy_active"
                          required
                        />
                      </label>
                      <button disabled={busy}>
                        {ar ? "حفظ التحقق" : "Save verification"}
                      </button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          </section>
          <section className={styles.panel}>
            <h2>{ar ? "طلبات الموافقة" : "Authorization queue"}</h2>
            <div className={styles.list}>
              {data?.requests.map((r) => (
                <article className={styles.card} key={r.id}>
                  <header>
                    <div>
                      <small>
                        {r.patientName} · {r.providerName}
                      </small>
                      <h2>{r.serviceLabel}</h2>
                    </div>
                    <span className={styles.pill} data-tone={r.status}>
                      {r.status.replaceAll("_", " ")}
                    </span>
                  </header>
                  <p className={styles.timeline}>{r.providerNote}</p>
                  {["submitted", "resubmitted"].includes(r.status) && (
                    <form
                      className={`${styles.form} ${styles.decision}`}
                      onSubmit={(e: FormEvent<HTMLFormElement>) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void post({
                          action: "decide_request",
                          requestId: r.id,
                          version: r.version,
                          decision: f.get("decision"),
                          reasonCode: f.get("reason"),
                          payerMessage: f.get("message"),
                          authorizationReference: f.get("reference"),
                          validFrom: f.get("from"),
                          validUntil: f.get("until"),
                        });
                      }}
                    >
                      <label>
                        {ar ? "القرار" : "Decision"}
                        <select name="decision">
                          <option value="approve">Approve</option>
                          <option value="decline">Decline</option>
                          <option value="request_information">
                            Request information
                          </option>
                        </select>
                      </label>
                      <label>
                        {ar ? "رمز السبب" : "Reason code"}
                        <select name="reason">
                          <option value="covered">covered</option>
                          <option value="not_covered">not_covered</option>
                          <option value="policy_inactive">
                            policy_inactive
                          </option>
                          <option value="information_required">
                            information_required
                          </option>
                          <option value="service_excluded">
                            service_excluded
                          </option>
                          <option value="limit_reached">limit_reached</option>
                          <option value="other">other</option>
                        </select>
                      </label>
                      <label className={styles.wide}>
                        {ar ? "رسالة واضحة" : "Clear message"}
                        <textarea name="message" required />
                      </label>
                      <label>
                        {ar
                          ? "مرجع الموافقة (للموافقة)"
                          : "Authorization reference (approval)"}
                        <input name="reference" />
                      </label>
                      <label>
                        {ar ? "صالح من" : "Valid from"}
                        <input type="date" name="from" />
                      </label>
                      <label>
                        {ar ? "صالح حتى" : "Valid until"}
                        <input type="date" name="until" />
                      </label>
                      <button className={styles.wide} disabled={busy}>
                        {ar ? "تسجيل القرار اليدوي" : "Record manual decision"}
                      </button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>
    </OperationsWorkspace>
  );
}
