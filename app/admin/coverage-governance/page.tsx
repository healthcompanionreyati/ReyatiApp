"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../../provider/credentials/verification-lifecycle.module.css";
type Data = {
  role: string;
  aggregateOnly: boolean;
  leaveMetrics: Record<string, number>;
  assignmentMetrics: Record<string, number>;
  rehearsals: Array<{
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const label = (v: string) => v.replaceAll("_", " ");
export default function CoverageGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/coverage-governance", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        location.assign("/sign-in?redirect_url=/admin/coverage-governance");
        return;
      }
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load coverage governance.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load coverage governance.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function run() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/coverage-governance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "rehearse" }),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw Error(p.message ?? "Rehearsal failed.");
      setNotice("36-scenario rehearsal passed with zero operational effects.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rehearsal failed.");
    } finally {
      setBusy(false);
    }
  }
  const total = (m: Record<string, number>) =>
    Object.values(m).reduce((a, b) => a + b, 0);
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar ? "حوكمة الإجازة والتغطية" : "Leave & substitute coverage governance"
      }
      description={
        ar
          ? "راقب الحالات المجمعة وبروفة ضوابط التداخل ومطابقة الاعتماد والنطاق والتسليم دون كشف مقدم رعاية أو مريض."
          : "Monitor aggregate lifecycle posture and rehearse overlap, credential, scope, and handover safeguards without exposing providers or patients."
      }
      eyebrow={ar ? "استمرارية قابلة للتدقيق" : "AUDITABLE COVERAGE CONTINUITY"}
      actions={
        <>
          <ActionLink href="/admin/workforce-governance" variant="quiet">
            {ar ? "حوكمة القوى العاملة" : "Workforce governance"}
          </ActionLink>
        </>
      }
    >
      <div className={styles.content}>
        <section className={styles.boundary}>
          <b>{ar ? "حوكمة مجمعة فقط" : "Aggregate governance only"}</b>
          <p>
            {ar
              ? "لا تعرض هذه المساحة الهويات أو المواعيد أو التسليم السريري ولا تنفذ إعادة تعيين أو إرسالاً."
              : "This workspace exposes no identities, appointments, or clinical handover content and performs no reassignment or delivery."}
          </p>
        </section>
        {notice && <div className={styles.notice}>{notice}</div>}
        {error && (
          <div className={styles.error} role="alert">
            {error}
            <button type="button" onClick={() => void load()}>
              Retry
            </button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>{ar ? "موقف الاستمرارية" : "Continuity posture"}</h2>
                  <p>{label(data.role)} · aggregate only</p>
                </div>
              </div>
              <div className={styles.metrics}>
                <div className={styles.metric}>
                  <span>Leave plans</span>
                  <b>{total(data.leaveMetrics)}</b>
                </div>
                <div className={styles.metric}>
                  <span>Coverage assignments</span>
                  <b>{total(data.assignmentMetrics)}</b>
                </div>
                <div className={styles.metric}>
                  <span>Pending review</span>
                  <b>
                    {(data.leaveMetrics.pending_review ?? 0) +
                      (data.assignmentMetrics.pending_review ?? 0)}
                  </b>
                </div>
                <div className={styles.metric}>
                  <span>Approved records</span>
                  <b>
                    {(data.leaveMetrics.approved_recorded ?? 0) +
                      (data.assignmentMetrics.approved_recorded ?? 0)}
                  </b>
                </div>
              </div>
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>
                    {ar
                      ? "بروفة الاستمرارية الاصطناعية"
                      : "Synthetic continuity rehearsal"}
                  </h2>
                  <p>
                    {ar
                      ? "36 سيناريو، صفر تغييرات مواعيد أو جداول أو إشعارات أو تعيينات تشغيلية."
                      : "36 scenarios; zero appointment, schedule, notification, or runtime-assignment changes."}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={busy}
                  onClick={() => void run()}
                >
                  {ar ? "تشغيل البروفة" : "Run rehearsal"}
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </AdminOperationsWorkspace>
  );
}
