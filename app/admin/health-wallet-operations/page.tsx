"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Data = {
  aggregateOnly: boolean;
  metrics: Record<string, { status: string; value: number }[]>;
  rehearsals: {
    id: string;
    scenarioCount: number;
    passedScenarios: number;
    result: string;
    executedAt: string;
  }[];
};
export default function Page() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/health-wallet-operations", {
          cache: "no-store",
        }),
        p = (await r.json().catch(() => ({}))) as { data?: Data };
      if (!r.ok || !p.data) throw Error("Unable to load governance");
      setData(p.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load governance");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function rehearse() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/health-wallet-operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rehearse" }),
      });
      if (!r.ok) throw Error("Rehearsal failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rehearsal failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "حوكمة عمليات المحفظة الصحية"
          : "Health Wallet operations governance"
      }
      description={
        ar
          ? "مؤشرات مجمعة فقط بدون هوية أو نص أو قيم سريرية."
          : "Aggregate operational posture without patient identity, draft text, record values, or clinical content."
      }
      eyebrow="AGGREGATE GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>{ar ? "المحتوى الخاص مستبعد" : "Private content excluded"}</b>
        <span>
          {ar
            ? "لا تعرض هذه الشاشة هوية أو تفاصيل سجل أو نص مسودة أو وصف ملاحظة."
            : "This surface excludes identity, record details, draft text, and concern descriptions."}
        </span>
      </section>
      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => void load()}>Retry</button>
        </div>
      )}
      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <small>AGGREGATE STATUS</small>
              <h2>{ar ? "حالة الوحدات" : "Module posture"}</h2>
            </div>
          </div>
          {!data ? (
            <div className={styles.empty}>Loading…</div>
          ) : (
            <div className={styles.list}>
              {Object.entries(data.metrics).map(([name, rows]) => (
                <article key={name}>
                  <div className={styles.cardTop}>
                    <b>{name.replaceAll("_", " ")}</b>
                    <span>{rows.reduce((n, r) => n + r.value, 0)}</span>
                  </div>
                  <p>
                    {rows.map((r) => `${r.status}: ${r.value}`).join(" · ") ||
                      "No records"}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <small>ZERO-SIDE-EFFECT TEST</small>
              <h2>{ar ? "تمرين السلامة" : "Safety rehearsal"}</h2>
            </div>
            <button disabled={busy} onClick={() => void rehearse()}>
              {busy ? "Running…" : "Run 60 scenarios"}
            </button>
          </div>
          <p>
            {ar
              ? "يؤكد عدم قبول ملفات أو تشغيل OCR أو منح وصول أو تعديل سجلات سريرية أو نقل خارجي."
              : "Confirms zero file acceptance, OCR runs, access grants, clinical record changes, or external transfers."}
          </p>
          <div className={styles.list}>
            {data?.rehearsals.map((r) => (
              <article key={r.id}>
                <div className={styles.cardTop}>
                  <b>{r.result}</b>
                  <span>
                    {r.passedScenarios}/{r.scenarioCount}
                  </span>
                </div>
                <p>{new Date(r.executedAt).toLocaleString()}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AdminOperationsWorkspace>
  );
}
