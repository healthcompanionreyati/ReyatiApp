"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
type Data = {
  metrics: Record<string, number>;
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
  visibility: string;
  flags: Record<string, boolean>;
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/admin/laboratory", {
    cache: "no-store",
    ...init,
  });
  const p = await r.json();
  if (r.status === 401) {
    location.assign("/sign-in?redirect_url=/admin/laboratory");
    throw new Error("Sign in required");
  }
  if (!r.ok) throw new Error(p.message || p.error || "Governance unavailable");
  return p.data;
}
export default function LaboratoryGovernance() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api()
        .then(setData)
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);
  async function rehearse() {
    setBusy(true);
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_rehearsal" }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to rehearse");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      title="Laboratory workflow assurance."
      description="Measure state transitions and rehearse safeguards without exposing patient, order, or result content."
      eyebrow="AGGREGATE GOVERNANCE"
    >
      <section className={styles.panel}>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.grid}>
          {Object.entries(data?.metrics || {}).map(([key, value]) => (
            <article className={styles.card} key={key}>
              <span>{key.replaceAll(/([A-Z_])/g, " $1")}</span>
              <div className={styles.metric}>{value}</div>
            </article>
          ))}
        </div>
        <p className={styles.boundary}>
          Aggregate-only visibility. External LIS integration, result upload,
          automated clinical interpretation, and automated urgent escalation are
          disabled.
        </p>
        <button
          className={styles.button}
          disabled={busy}
          onClick={() => void rehearse()}
        >
          Run 12-scenario synthetic rehearsal
        </button>
        <div className={styles.grid}>
          {data?.rehearsals.map((r) => (
            <article className={styles.card} key={r.id}>
              <span className={styles.pill}>{r.result}</span>
              <h3>{r.scenarioCount} scenarios</h3>
              <p>
                {new Date(r.executedAt).toLocaleString()} · zero operational
                side effects
              </p>
            </article>
          ))}
        </div>
      </section>
    </AdminOperationsWorkspace>
  );
}
