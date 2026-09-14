"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type D = {
  role: string;
  aggregateOnly: boolean;
  posture: {
    exchangeType: string;
    dataClassification: string;
    status: string;
    value: number;
  }[];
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
    [d, setD] = useState<D | null>(null),
    [e, setE] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setE("");
    try {
      const r = await fetch(
          "/api/admin/integration-payload-security?view=governance",
          { cache: "no-store" },
        ),
        p = (await r.json()) as { data?: D };
      if (!r.ok || !p.data)
        throw Error("Unable to load payload security posture");
      setD(p.data);
    } catch (x) {
      setE(x instanceof Error ? x.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function run() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/integration-payload-security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rehearse" }),
      });
      if (!r.ok) throw Error("Rehearsal failed");
      await load();
    } catch (x) {
      setE(x instanceof Error ? x.message : "Failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "حالة حماية الحمولة" : "Payload protection posture"}
      description={
        ar
          ? "مجاميع خالية من البيانات والهوية واختبار لا يعالج أي حمولة."
          : "Data-free, identity-free aggregates and zero-side-effect rehearsal evidence."
      }
      eyebrow="AGGREGATE PAYLOAD GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>{ar ? "لا توجد بيانات حساسة" : "No sensitive payload data"}</b>
        <span>
          {ar
            ? "تعرض هذه الصفحة نوع التبادل والتصنيف والحالة والأعداد فقط."
            : "This view contains exchange type, classification, workflow status, and counts only."}
        </span>
      </section>
      {e && (
        <div className={styles.error}>
          {e}
          <button onClick={() => void load()}>Retry</button>
        </div>
      )}
      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>Protection posture</h2>
          </div>
          <div className={styles.list}>
            {d?.posture.map((p, i) => (
              <article key={`${p.exchangeType}-${p.dataClassification}-${i}`}>
                <div className={styles.cardTop}>
                  <b>{p.exchangeType.replaceAll("_", " ")}</b>
                  <span>{p.value}</span>
                </div>
                <p>
                  {p.dataClassification.replaceAll("_", " ")} · {p.status}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>40-scenario rehearsal</h2>
            <button
              disabled={busy || d?.role !== "platform_admin"}
              onClick={() => void run()}
            >
              {busy ? "Running…" : "Run rehearsal"}
            </button>
          </div>
          <div className={styles.list}>
            {d?.rehearsals.map((r) => (
              <article key={r.id}>
                <div className={styles.cardTop}>
                  <b>{r.result}</b>
                  <span>
                    {r.passedScenarios}/{r.scenarioCount}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AdminOperationsWorkspace>
  );
}
