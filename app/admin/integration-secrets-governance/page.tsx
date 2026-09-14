"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import styles from "@/app/appointment-journey.module.css";
type D = {
  role: string;
  aggregateOnly: boolean;
  assets: {
    environmentCode: string;
    category: string;
    ageBand: string;
    value: number;
  }[];
  plans: { status: string; targetWindowBand: string; value: number }[];
  rehearsals: {
    id: string;
    scenarioCount: number;
    passedScenarios: number;
    result: string;
  }[];
};
export default function Page() {
  const [d, setD] = useState<D | null>(null),
    [e, setE] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setE("");
    try {
      const r = await fetch("/api/admin/integration-secrets?view=governance", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: D };
      if (!r.ok || !p.data) throw Error("Unable to load secret governance");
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
      const r = await fetch("/api/admin/integration-secrets", {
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
      title="Secret and rotation posture"
      description="Identity-free metadata aggregates and zero-secret rehearsal evidence."
      eyebrow="AGGREGATE SECURITY GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>No secret material</b>
        <span>
          This view contains category, environment, age, workflow status, and
          counts only.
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
            <h2>Asset posture</h2>
          </div>
          <div className={styles.list}>
            {d?.assets.map((a, i) => (
              <article key={`${a.category}-${a.environmentCode}-${i}`}>
                <div className={styles.cardTop}>
                  <b>{a.category.replaceAll("_", " ")}</b>
                  <span>{a.value}</span>
                </div>
                <p>
                  {a.environmentCode} · {a.ageBand.replaceAll("_", " ")}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>35-scenario rehearsal</h2>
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
