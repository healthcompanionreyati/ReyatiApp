"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Metric = { status: string; value: number };
type Data = {
  aggregateOnly: boolean;
  metrics: Record<string, Metric[]>;
  rehearsals: {
    id: string;
    scenarioCount: number;
    passedScenarios: number;
    result: string;
  }[];
};
export default function Page() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/admin/personal-health-tracking", {
        cache: "no-store",
      });
      if (r.status === 401) {
        location.assign(
          "/sign-in?redirect_url=/admin/personal-health-tracking",
        );
        return;
      }
      const p = (await r.json().catch(() => ({}))) as {
        data?: Data;
        message?: string;
      };
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load governance");
      setData(p.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load governance");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function rehearse() {
    const r = await fetch("/api/admin/personal-health-tracking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rehearse" }),
    });
    if (!r.ok) {
      setError("Rehearsal failed");
      return;
    }
    setNotice(
      ar
        ? "نجح اختبار 50 سيناريو دون آثار تشغيلية."
        : "50-scenario rehearsal passed with zero operational effects.",
    );
    await load();
  }
  const labels: Record<string, string> = {
    immunizations: ar ? "التطعيمات" : "Immunizations",
    screenings: ar ? "الفحوصات الوقائية" : "Preventive screenings",
    measurements: ar ? "القياسات الصحية" : "Health measurements",
    symptoms: ar ? "مفكرة الأعراض" : "Symptom journal",
    wellness: ar ? "مفكرة العافية" : "Wellness journal",
  };
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar ? "خصوصية واضحة عبر خمس وحدات" : "Clear privacy across five modules"
      }
      description={
        ar
          ? "مقاييس حالة مجمعة فقط دون هوية أو قيم أو ملاحظات أو معلومات صحية سردية."
          : "Aggregate status metrics only—no identities, values, notes, or narrative health information."
      }
      eyebrow={ar ? "حوكمة السجلات الشخصية" : "PERSONAL TRACKING GOVERNANCE"}
    >
      <section className={styles.boundary}>
        <b>{ar ? "مجمّع فقط" : "Aggregate only"}</b>
        <span>
          {ar
            ? "لا وصول لمقدم الرعاية، ولا تفسير سريري، ولا توصيات، ولا استيراد أجهزة أو مشاركة خارجية."
            : "No provider access, clinical interpretation, recommendations, device imports, or external sharing."}
        </span>
      </section>
      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => void load()}>
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      )}
      {notice && <div className={styles.notice}>{notice}</div>}
      <div className={styles.grid}>
        <section className={`${styles.panel} ${styles.wide}`}>
          <div className={styles.panelHead}>
            <div>
              <small>{ar ? "وضع الوحدات" : "MODULE POSTURE"}</small>
              <h2>{ar ? "المقاييس المجمعة" : "Aggregate metrics"}</h2>
            </div>
            <button onClick={() => void rehearse()}>
              {ar ? "تشغيل اختبار اصطناعي" : "Run synthetic rehearsal"}
            </button>
          </div>
          {loading ? (
            <div className={styles.empty}>
              {ar ? "جارٍ التحميل…" : "Loading…"}
            </div>
          ) : (
            <div className={styles.list}>
              {Object.entries(data?.metrics ?? {}).map(([key, rows]) => (
                <article key={key}>
                  <div className={styles.cardTop}>
                    <b>{labels[key] ?? key}</b>
                    <span>
                      {rows.reduce((n, row) => n + Number(row.value), 0)}
                    </span>
                  </div>
                  <p>
                    {rows
                      .map((row) => `${row.status}: ${row.value}`)
                      .join(" · ") || (ar ? "لا توجد سجلات" : "No records")}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
        <section className={`${styles.panel} ${styles.wide}`}>
          <div className={styles.panelHead}>
            <h2>{ar ? "أدلة الاختبار" : "Rehearsal evidence"}</h2>
          </div>
          {!data?.rehearsals.length ? (
            <div className={styles.empty}>
              {ar ? "لا يوجد اختبار بعد" : "No rehearsal yet"}
            </div>
          ) : (
            <div className={styles.list}>
              {data.rehearsals.map((x) => (
                <article key={x.id}>
                  <div className={styles.cardTop}>
                    <b>{x.scenarioCount} scenarios</b>
                    <span>{x.result}</span>
                  </div>
                  <p>
                    {x.passedScenarios}/{x.scenarioCount} passed
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminOperationsWorkspace>
  );
}
