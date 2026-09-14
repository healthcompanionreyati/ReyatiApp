"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import styles from "@/app/appointment-journey.module.css";
type Data = {
  metrics: Record<string, { status: string; value: number }[]>;
  rehearsals: {
    id: string;
    scenarioCount: number;
    passedScenarios: number;
    result: string;
  }[];
};
const links = [
  { href: "/admin/api-clients", name: "API clients" },
  { href: "/admin/webhook-endpoints", name: "Webhook endpoints" },
  { href: "/admin/partner-conformance", name: "Partner conformance" },
  { href: "/admin/terminology-sets", name: "Terminology sets" },
  { href: "/admin/patient-match-exceptions", name: "Patient-match exceptions" },
];
export default function Page() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/integration-assurance", {
          cache: "no-store",
        }),
        payload = (await response.json()) as { data?: Data };
      if (!response.ok || !payload.data)
        throw Error("Unable to load integration assurance");
      setData(payload.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function rehearse() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/integration-assurance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rehearse" }),
      });
      if (!response.ok) throw Error("Rehearsal failed");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      title="External connection assurance"
      description="Aggregate governance, independent review, and zero-side-effect rehearsal evidence."
      eyebrow="INTEGRATION ASSURANCE"
    >
      <section className={styles.boundary}>
        <b>Runtime effects disabled</b>
        <span>
          No credential issuance, webhook activation, certification, terminology
          publication, or patient merge.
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
            <h2>Assurance workspaces</h2>
          </div>
          <div className={styles.list}>
            {links.map((link) => (
              <article key={link.href}>
                <div className={styles.cardTop}>
                  <b>{link.name}</b>
                  <a href={link.href}>Open →</a>
                </div>
              </article>
            ))}
          </div>
          <div className={styles.list}>
            {data &&
              Object.entries(data.metrics).map(([name, rows]) => (
                <article key={name}>
                  <div className={styles.cardTop}>
                    <b>{name.replaceAll("_", " ")}</b>
                    <span>{rows.reduce((sum, row) => sum + row.value, 0)}</span>
                  </div>
                  <p>
                    {rows
                      .map((row) => `${row.status}: ${row.value}`)
                      .join(" · ") || "No records"}
                  </p>
                </article>
              ))}
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>100-scenario rehearsal</h2>
            <button disabled={busy} onClick={() => void rehearse()}>
              {busy ? "Running…" : "Run rehearsal"}
            </button>
          </div>
          <div className={styles.list}>
            {data?.rehearsals.map((result) => (
              <article key={result.id}>
                <div className={styles.cardTop}>
                  <b>{result.result}</b>
                  <span>
                    {result.passedScenarios}/{result.scenarioCount}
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
