"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type D = {
  role: string;
  aggregateOnly: boolean;
  assets: {
    environmentCode: string;
    purposeCode: string;
    expiryBand: string;
    value: number;
  }[];
  plans: { status: string; targetWindow: string; value: number }[];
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
          "/api/admin/integration-certificates?view=governance",
          { cache: "no-store" },
        ),
        p = (await r.json()) as { data?: D };
      if (!r.ok || !p.data)
        throw Error("Unable to load certificate governance");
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
      const r = await fetch("/api/admin/integration-certificates", {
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
      title={ar ? "حالة الشهادات والتجديد" : "Certificate and renewal posture"}
      description={
        ar
          ? "مجاميع خالية من الهوية ودليل اختبار لا يغير أي اتصال."
          : "Identity-free metadata aggregates and zero-side-effect rehearsal evidence."
      }
      eyebrow="AGGREGATE TRUST GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>{ar ? "لا توجد مواد شهادة" : "No certificate material"}</b>
        <span>
          {ar
            ? "تعرض هذه الصفحة الغرض والبيئة ونطاق الانتهاء والحالة والأعداد فقط."
            : "This view contains purpose, environment, expiry band, workflow status, and counts only."}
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
            <h2>Expiry posture</h2>
          </div>
          <div className={styles.list}>
            {d?.assets.map((a, i) => (
              <article key={`${a.purposeCode}-${a.environmentCode}-${i}`}>
                <div className={styles.cardTop}>
                  <b>{a.purposeCode.replaceAll("_", " ")}</b>
                  <span>{a.value}</span>
                </div>
                <p>
                  {a.environmentCode} · {a.expiryBand.replaceAll("_", " ")}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>36-scenario rehearsal</h2>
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
