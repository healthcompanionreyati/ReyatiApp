"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../../provider/team-access/provider-operations.module.css";
type Data = {
  role: string;
  aggregateOnly: boolean;
  accessMetrics: Record<string, number>;
  scheduleMetrics: Record<string, number>;
  boundaries: Record<string, boolean>;
};
const label = (v: string) => v.replaceAll("_", " ");
export default function Governance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/provider-operations-governance", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data };
      if (!r.ok || !p.data)
        throw new Error("Unable to load aggregate governance.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load aggregate governance.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "حوكمة عمليات المزود" : "Provider operations governance"}
      description={
        ar
          ? "مقاييس مجمعة لاقتراحات الوصول وقواعد الجدولة دون هويات أو تفاصيل تشغيلية."
          : "Aggregate access-proposal and scheduling-rule metrics without identities or operational copy."
      }
      eyebrow="aggregate assurance"
      summary={
        <>
          <a className={styles.secondary} href="/admin">
            Admin home
          </a>
        </>
      }
      bodyClassName={styles.admin}
    >
      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => void load()}>Retry</button>
        </div>
      )}
      {data && (
        <>
          <section className={styles.boundary}>
            <b>Aggregate only · {data.role}</b>
            <p>
              No staff references, location scopes, schedule copy, patient
              information, or clinical data are exposed here.
            </p>
          </section>
          <div className={styles.split}>
            <section className={styles.panel}>
              <h2>Team-access lifecycle</h2>
              <div className={styles.metrics}>
                {Object.entries(data.accessMetrics).map(([k, v]) => (
                  <article key={k}>
                    <b>{v}</b>
                    <span>{label(k)}</span>
                  </article>
                ))}
              </div>
            </section>
            <section className={styles.panel}>
              <h2>Scheduling lifecycle</h2>
              <div className={styles.metrics}>
                {Object.entries(data.scheduleMetrics).map(([k, v]) => (
                  <article key={k}>
                    <b>{v}</b>
                    <span>{label(k)}</span>
                  </article>
                ))}
              </div>
            </section>
          </div>
          <section className={styles.panel}>
            <h2>Disabled external and automatic effects</h2>
            <div className={styles.metrics}>
              {Object.entries(data.boundaries).map(([k, v]) => (
                <article key={k}>
                  <b>{v ? "ON" : "OFF"}</b>
                  <span>{label(k)}</span>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </AdminOperationsWorkspace>
  );
}
