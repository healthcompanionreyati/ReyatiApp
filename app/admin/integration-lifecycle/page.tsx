"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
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
const links = [
  { h: "/admin/api-contracts", n: "API contract versions" },
  { h: "/admin/api-deprecations", n: "Deprecation plans" },
  { h: "/admin/integration-retention", n: "Integration retention" },
  { h: "/admin/partner-sla", n: "Partner service levels" },
  { h: "/admin/exchange-purposes", n: "Exchange purposes" },
];
export default function Page() {
  const [d, setD] = useState<D | null>(null),
    [e, setE] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setE("");
    try {
      const r = await fetch("/api/admin/integration-lifecycle", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: D };
      if (!r.ok || !p.data) throw Error("Unable to load lifecycle governance");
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
      const r = await fetch("/api/admin/integration-lifecycle", {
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
      title="Integration lifecycle governance"
      description="Contract, retirement, retention, service-level, and purpose evidence without runtime effects."
      eyebrow="AGGREGATE GOVERNANCE"
    >
      <section className={styles.boundary}>
        <b>Human controlled</b>
        <span>
          No contract publication, traffic routing, data deletion, SLA
          enforcement, or consent-rule activation.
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
            <h2>Lifecycle workspaces</h2>
          </div>
          <div className={styles.list}>
            {links.map((x) => (
              <article key={x.h}>
                <div className={styles.cardTop}>
                  <b>{x.n}</b>
                  <a href={x.h}>Open →</a>
                </div>
              </article>
            ))}
          </div>
          {d &&
            Object.entries(d.metrics).map(([n, rows]) => (
              <article key={n}>
                <div className={styles.cardTop}>
                  <b>{n.replaceAll("_", " ")}</b>
                  <span>{rows.reduce((a, r) => a + r.value, 0)}</span>
                </div>
              </article>
            ))}
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>100-scenario rehearsal</h2>
            <button disabled={busy} onClick={() => void run()}>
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
