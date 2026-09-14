"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type D = {
  metrics: Record<string, { status: string; value: number }[]>;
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
    [data, setData] = useState<D | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/release-two-readiness", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: D };
      if (!r.ok || !p.data) throw Error("Unable to load governance");
      setData(p.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function run() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/release-two-readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rehearse" }),
      });
      if (!r.ok) throw Error("Rehearsal failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar ? "حوكمة جاهزية الإصدار الثاني" : "Release 2 readiness governance"
      }
      description={
        ar
          ? "مؤشرات مجمعة وتمرين دون آثار تشغيلية."
          : "Aggregate posture and a zero-operational-effect rehearsal."
      }
      eyebrow="RELEASE 2 GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>Foundation only</b>
        <span>
          No external connection, device import, profile activation, automatic
          repair, or live tenant theme application.
        </span>
      </section>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>Aggregate modules</h2>
          </div>
          <div className={styles.list}>
            {data &&
              Object.entries(data.metrics).map(([n, rows]) => (
                <article key={n}>
                  <div className={styles.cardTop}>
                    <b>{n.replaceAll("_", " ")}</b>
                    <span>{rows.reduce((a, r) => a + r.value, 0)}</span>
                  </div>
                  <p>
                    {rows.map((r) => `${r.status}: ${r.value}`).join(" · ") ||
                      "No records"}
                  </p>
                </article>
              ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>75-scenario safety rehearsal</h2>
            <button disabled={busy} onClick={() => void run()}>
              {busy ? "Running…" : "Run rehearsal"}
            </button>
          </div>
          <p>Verifies every external and runtime side effect remains zero.</p>
          <div className={styles.list}>
            {data?.rehearsals.map((r) => (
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
