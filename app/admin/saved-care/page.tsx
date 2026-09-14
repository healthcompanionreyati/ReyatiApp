"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/care-operations.module.css";
type Data = {
  visibility: string;
  metrics: {
    activeFavourites: number;
    removedFavourites: number;
    activeComparisons: number;
    archivedComparisons: number;
  };
  rehearsals: Array<{
    id: string;
    result: string;
    executedAt: string;
    scenarioCount: number;
  }>;
};
export default function SavedCareGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/saved-care", {
        cache: "no-store",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error);
      setData(payload.data);
      setError("");
    } catch {
      setError(
        ar ? "تعذر تحميل الحوكمة." : "Governance data could not be loaded.",
      );
    }
  }, [ar]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function rehearse() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/saved-care", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_rehearsal" }),
      });
      if (!response.ok) throw new Error();
      await load();
    } catch {
      setError(ar ? "فشل الاختبار." : "Rehearsal failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "حوكمة الرعاية المحفوظة" : "Saved-care governance"}
      description={
        ar
          ? "لا تعرض هذه المساحة هوية المرضى أو مقدمي الرعاية أو محتوى المقارنات."
          : "This workspace never exposes patient identity, provider identity, or comparison contents."
      }
      eyebrow={ar ? "حوكمة مجمعة فقط" : "Aggregate governance only"}
    >
      <div className={styles.content}>
        {error && (
          <p className={`${styles.status} ${styles.error}`} role="alert">
            {error}
          </p>
        )}
        <section className={styles.panel}>
          <h2>{ar ? "المقاييس المجمعة" : "Aggregate metrics"}</h2>
          <div className={styles.metricGrid}>
            {Object.entries(data?.metrics ?? {}).map(([key, value]) => (
              <div className={styles.metric} key={key}>
                <b>{value}</b>
                <span>{key}</span>
              </div>
            ))}
          </div>
        </section>
        <section className={styles.panel}>
          <h2>
            {ar ? "اختبار بلا آثار جانبية" : "Zero-side-effect rehearsal"}
          </h2>
          <p className={styles.muted}>
            {ar
              ? "يتحقق من الخصوصية، والملكية، وحدود المقارنة، ومنع الترتيب المدفوع والإفصاح لمقدم الرعاية."
              : "Validates privacy, ownership, comparison limits, sponsored-ranking exclusion, and no favourite disclosure to providers."}
          </p>
          <button
            className={styles.primary}
            type="button"
            disabled={busy}
            onClick={() => void rehearse()}
          >
            {busy
              ? ar
                ? "جارٍ التشغيل…"
                : "Running…"
              : ar
                ? "تشغيل 16 سيناريو"
                : "Run 16 scenarios"}
          </button>
          <div className={styles.grid}>
            {data?.rehearsals.map((item) => (
              <article className={styles.card} key={item.id}>
                <h3>{item.result}</h3>
                <p>
                  {item.scenarioCount} scenarios ·{" "}
                  {new Date(item.executedAt).toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AdminOperationsWorkspace>
  );
}
