"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/clinical-services.module.css";
type Data = {
  metrics: Record<string, number>;
  boundaries: Record<string, boolean>;
  rehearsals: Array<{
    id: string;
    scenarioCount: number;
    passedScenarios: number;
    result: string;
    executedAt: string;
  }>;
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/admin/insurance", { cache: "no-store", ...init }),
    p = await r.json();
  if (r.status === 401) {
    location.assign("/sign-in?redirect_url=/admin/insurance");
    throw new Error("Sign in required");
  }
  if (!r.ok)
    throw new Error(p.message || p.error || "Governance view is unavailable");
  return p.data as Data;
}
export default function InsuranceGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(() => api().then(setData), []);
  useEffect(() => {
    queueMicrotask(() => void load().catch((e) => setError(e.message)));
  }, [load]);
  async function rehearse() {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_rehearsal" }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to run rehearsal");
    } finally {
      setBusy(false);
    }
  }
  const metricEntries = Object.entries(data?.metrics || {});
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "حوكمة الأهلية والموافقة"
          : "Eligibility & authorization governance"
      }
      description={
        ar
          ? "راقب نتائج دورة العمل اليدوية واختبر حدود التحكم دون لمس السجلات التشغيلية أو شركات التأمين الخارجية."
          : "Monitor manual lifecycle outcomes and rehearse control boundaries without touching operational records or external payers."
      }
      eyebrow={ar ? "مستوى التحكم بالتأمين" : "INSURANCE CONTROL PLANE"}
      summary={
        <>
          <p>
            {ar
              ? "حوكمة مجمعة فقط. محتوى المريض ومقدم الرعاية مستبعد."
              : "Aggregate governance only. Patient and provider content is excluded."}
          </p>
        </>
      }
      bodyClassName={styles.content}
    >
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.metrics}>
        {metricEntries.map(([label, value]) => (
          <article className={styles.metric} key={label}>
            <b>{value}</b>
            <span>{label.replaceAll(/([A-Z])/g, " $1")}</span>
          </article>
        ))}
      </div>
      <div className={styles.two}>
        <article className={styles.panel}>
          <h2>{ar ? "حدود صارمة" : "Hard boundaries"}</h2>
          <ul>
            {Object.entries(data?.boundaries || {}).map(([label, enabled]) => (
              <li key={label}>
                <b>
                  {enabled
                    ? ar
                      ? "مفعّل"
                      : "Enabled"
                    : ar
                      ? "محظور"
                      : "Blocked"}
                </b>{" "}
                · {label.replaceAll(/([A-Z])/g, " $1")}
              </li>
            ))}
          </ul>
        </article>
        <article className={styles.panel}>
          <h2>
            {ar ? "اختبار دون آثار جانبية" : "Zero-side-effect rehearsal"}
          </h2>
          <p className={styles.muted}>
            {ar
              ? "يشغل 18 سيناريو تحكم تجريبيًا دون إنشاء وثائق أو طلبات أو رسائل أو مطالبات أو ضمانات دفع."
              : "Runs 18 synthetic control scenarios. It creates no policies, requests, payer messages, claims, or payment guarantees."}
          </p>
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() => void rehearse()}
          >
            {busy
              ? ar
                ? "جارٍ التشغيل…"
                : "Running…"
              : ar
                ? "تشغيل الاختبار"
                : "Run rehearsal"}
          </button>
          <div className={styles.list}>
            {data?.rehearsals.map((r) => (
              <p className={styles.timeline} key={r.id}>
                <b>{r.result.toUpperCase()}</b> · {r.passedScenarios}/
                {r.scenarioCount} {ar ? "سيناريو" : "scenarios"}
                <br />
                <small>
                  {new Date(r.executedAt).toLocaleString(
                    ar ? "ar-QA" : "en-QA",
                  )}
                </small>
              </p>
            ))}
          </div>
        </article>
      </div>
    </AdminOperationsWorkspace>
  );
}
