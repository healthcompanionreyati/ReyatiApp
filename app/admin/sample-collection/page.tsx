"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";
type Data = {
  metrics: Record<string, number>;
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
  boundaries: Record<string, boolean>;
  visibility: string;
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/sample-collection", {
    cache: "no-store",
    ...init,
  });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/admin/sample-collection");
    throw new Error("Sign in required");
  }
  if (!response.ok)
    throw new Error(
      payload.message || payload.error || "Governance unavailable",
    );
  return payload.data;
}
export default function SampleCollectionGovernance() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(() => api().then(setData), []);
  useEffect(() => {
    void load().catch((e) => setError(e.message));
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
  return (
    <AdminOperationsWorkspace
      title="Collection workflow oversight."
      description="Observe lifecycle volumes and rehearse safety controls without accessing patient-level collection details."
      eyebrow="R12-E04 · CONTROLLED GOVERNANCE"
      summary={
        <>
          <p>
            Aggregate governance only. Patient address, access, accessibility,
            collector credentials, and order contents are excluded.
          </p>
        </>
      }
      bodyClassName={styles.content}
    >
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.metrics}>
        {Object.entries(data?.metrics || {}).map(([key, value]) => (
          <article key={key}>
            <b>{value}</b>
            <span>{key.replaceAll("_", " ")}</span>
          </article>
        ))}
      </div>
      <div className={styles.governance}>
        <article>
          <h2>Hard boundaries</h2>
          <ul>
            <li>No location tracking</li>
            <li>No external courier</li>
            <li>No automatic collector assignment</li>
            <li>No result interpretation</li>
            <li>No substitution for critical-result protocols</li>
          </ul>
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() => void rehearse()}
          >
            Run 14-scenario synthetic rehearsal
          </button>
        </article>
        <article>
          <h2>Latest rehearsals</h2>
          {data?.rehearsals.map((r) => (
            <p className={styles.collector} key={r.id}>
              <b>
                {r.result} · {r.scenarioCount} scenarios
              </b>
              <br />
              <small>
                {new Date(r.executedAt).toLocaleString()} · zero operational
                side effects
              </small>
            </p>
          ))}
          {data && !data.rehearsals.length && <p>No rehearsals recorded.</p>}
        </article>
      </div>
    </AdminOperationsWorkspace>
  );
}
