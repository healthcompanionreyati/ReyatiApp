"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";
type Data = {
  metrics: Record<string, number>;
  aggregateLedgerBalanceMinor: number;
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
  visibility: string;
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/benefits", {
    cache: "no-store",
    ...init,
  });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/admin/benefits");
    throw new Error("Sign in required");
  }
  if (!response.ok)
    throw new Error(
      payload.message || payload.error || "Governance unavailable",
    );
  return payload.data as Data;
}
export default function EmployerBenefitGovernancePage() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(() => api().then(setData), []);
  useEffect(() => {
    queueMicrotask(
      () => void load().catch((reason) => setError(reason.message)),
    );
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
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to rehearse");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      title="Benefits without employer health visibility."
      description="Monitor aggregate lifecycle signals and rehearse separation controls without opening tenant or patient-level records."
      eyebrow="CONTROLLED PROGRAMME GOVERNANCE"
      summary={
        <>
          <p>
            Aggregate governance only. Employers, patient identities, invitation
            hashes, clinical activity, and source references are excluded.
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
            <span>{key.replaceAll(/([A-Z])/g, " $1")}</span>
          </article>
        ))}
      </div>
      <div className={styles.governance}>
        <article>
          <h2>Hard boundaries</h2>
          <ul>
            <li>Draft programmes only</li>
            <li>No claims processing or external money movement</li>
            <li>No clinical data in eligibility</li>
            <li>No employee identity disclosure to platform operators</li>
            <li>Append-only ledger entries with idempotency</li>
          </ul>
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() => void rehearse()}
          >
            Run 16-scenario synthetic rehearsal
          </button>
        </article>
        <article>
          <h2>Latest rehearsals</h2>
          {data?.rehearsals.map((item) => (
            <p className={styles.auditItem} key={item.id}>
              <b>
                {item.result} · {item.scenarioCount} scenarios
              </b>
              <small>
                {new Date(item.executedAt).toLocaleString()} · zero operational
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
