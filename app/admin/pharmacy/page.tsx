"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";
import { useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
type Rehearsal = {
  id: string;
  result: string;
  scenarioCount: number;
  passedScenarios: number;
  executedAt: string;
};
type Data = {
  role: string;
  metrics: Record<string, number>;
  pendingProviderReviews: number;
  approvedPharmacies: number;
  rehearsals: Rehearsal[];
  visibility: string;
  boundaries: Record<string, boolean>;
};
export default function AdminPharmacy() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/pharmacy", { cache: "no-store" }),
      p = await r.json();
    if (r.status === 401) {
      location.assign("/sign-in?redirect_url=/admin/pharmacy");
      return;
    }
    if (!r.ok) throw new Error(p.message || "Pharmacy governance unavailable");
    setData(p.data);
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load().catch((e) => setError(e.message)));
  }, [load]);
  async function rehearse() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/pharmacy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "run_rehearsal" }),
        }),
        p = await r.json();
      if (!r.ok) throw new Error(p.message || "Rehearsal failed");
      setNotice(
        `${p.data.passedScenarios}/${p.data.scenarioCount} synthetic scenarios passed with zero operational side effects.`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rehearsal failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      title="Operational evidence without clinical visibility."
      description="Monitor workflow volumes and rehearse the safety boundary using synthetic scenarios only. No prescription content, patient identity, inventory, payment, courier, or external-system data appears here."
      eyebrow="AGGREGATE PHARMACY GOVERNANCE"
      actions={
        <>
          <ActionLink href="/admin/audit" variant="quiet">
            Audit ledger
          </ActionLink>
          <ActionLink href="/admin/pharmacy" variant="quiet">
            Pharmacy governance
          </ActionLink>
        </>
      }
    >
      <section className={styles.panel}>
        {error && <p className={styles.error}>{error}</p>}
        {notice && <p className={styles.notice}>{notice}</p>}
        <div className={styles.metrics}>
          <article className={styles.metric}>
            <b>{data?.approvedPharmacies ?? 0}</b>
            <span>approved pharmacies</span>
          </article>
          <article className={styles.metric}>
            <b>{data?.pendingProviderReviews ?? 0}</b>
            <span>pending provider reviews</span>
          </article>
          {Object.entries(data?.metrics ?? {}).map(([key, value]) => (
            <article className={styles.metric} key={key}>
              <b>{value}</b>
              <span>{key.replaceAll("_", " ")}</span>
            </article>
          ))}
        </div>
        <p className={styles.boundary}>
          Visibility: aggregate only. Automated refill approval, OCR medication
          actions, inventory, controlled-drug systems, payments, courier
          tracking, and every external integration remain disabled.
        </p>
        {data?.role === "platform_admin" && (
          <button
            className={styles.button}
            disabled={busy}
            onClick={() => void rehearse()}
          >
            Run zero-side-effect rehearsal
          </button>
        )}
        <div className={styles.grid}>
          {data?.rehearsals.map((item) => (
            <article className={styles.card} key={item.id}>
              <span className={styles.pill}>{item.result}</span>
              <h3>
                {item.passedScenarios}/{item.scenarioCount} scenarios
              </h3>
              <p className={styles.meta}>
                {new Date(item.executedAt).toLocaleString()} · synthetic only ·
                zero external requests
              </p>
            </article>
          ))}
        </div>
      </section>
    </AdminOperationsWorkspace>
  );
}
