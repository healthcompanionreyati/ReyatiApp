"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type D = {
  role: string;
  aggregateOnly: boolean;
  posture: {
    dependencyClass: string;
    criticalityBand: string;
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
          "/api/admin/integration-resilience?view=governance",
          { cache: "no-store" },
        ),
        p = (await r.json()) as { data?: D };
      if (!r.ok || !p.data) throw Error("Unable to load resilience posture");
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
      const r = await fetch("/api/admin/integration-resilience", {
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
      title={ar ? "حالة مرونة التكامل" : "Integration resilience posture"}
      description={
        ar
          ? "مجاميع خالية من تفاصيل التبعية واختبار لا يغير أي خدمة."
          : "Dependency-detail-free aggregates and zero-side-effect rehearsal evidence."
      }
      eyebrow="AGGREGATE CONTINUITY GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>
          {ar
            ? "لا توجد تفاصيل تشغيلية حساسة"
            : "No sensitive operational details"}
        </b>
        <span>
          {ar
            ? "تعرض هذه الصفحة فئة التبعية والأهمية والحالة والأعداد فقط."
            : "This view contains dependency class, criticality, workflow status, and counts only."}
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
            <h2>Resilience posture</h2>
          </div>
          <div className={styles.list}>
            {d?.posture.map((p, i) => (
              <article key={`${p.dependencyClass}-${p.criticalityBand}-${i}`}>
                <div className={styles.cardTop}>
                  <b>{p.dependencyClass.replaceAll("_", " ")}</b>
                  <span>{p.value}</span>
                </div>
                <p>
                  {p.criticalityBand.replaceAll("_", " ")} · {p.status}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>44-scenario rehearsal</h2>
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
