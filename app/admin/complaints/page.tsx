"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/care-operations.module.css";

type Submission = {
  id: string;
  kind: string;
  details: string;
  createdAt: string;
};
type QueueItem = {
  id: string;
  reference: string;
  category: string;
  queue: string;
  subject: string;
  narrative: string;
  desiredOutcome: string;
  status: string;
  severity: string;
  assignedToCurrentUser: boolean;
  assigned: boolean;
  version: number;
  submittedAt: string;
  submissions: Submission[];
};
type AdminData = {
  role: string;
  accessibleQueues: string[];
  visibility: string;
  metrics: Record<string, number>;
  queue: QueueItem[];
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};

export default function ComplaintsAdministrationPage() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar";
  const [data, setData] = useState<AdminData | null>(null),
    [queueFilter, setQueueFilter] = useState("all"),
    [severity, setSeverity] = useState<Record<string, string>>({}),
    [routeQueue, setRouteQueue] = useState<Record<string, string>>({}),
    [reason, setReason] = useState<Record<string, string>>({}),
    [resolution, setResolution] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/complaints", {
        cache: "no-store",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error);
      setData(payload.data);
      setError("");
    } catch {
      setError(
        ar
          ? "تعذر تحميل عمليات الملاحظات والسلامة."
          : "Complaints and safety operations could not be loaded.",
      );
    }
  }, [ar]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function act(body: Record<string, unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || payload.error);
      setMessage(success);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : ar
            ? "فشلت العملية."
            : "The operation failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  const queueLabel = (value: string) =>
    ({
      service: ar ? "الخدمة" : "Service",
      privacy: ar ? "الخصوصية" : "Privacy",
      clinical_safety: ar ? "السلامة السريرية" : "Clinical safety",
    })[value] ?? value;
  const visible =
    data?.queue.filter(
      (item) => queueFilter === "all" || item.queue === queueFilter,
    ) ?? [];
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar ? "عمليات الملاحظات والسلامة" : "Complaints & safety operations"
      }
      description={
        ar
          ? "افصل قوائم الخدمة والخصوصية والسلامة، وسجّل كل قرار مع رمز سبب وإصدار متفائل."
          : "Keep service, privacy, and safety queues separate, with every human decision reason-coded and version-controlled."
      }
      eyebrow={
        ar ? "معالجة بشرية خاضعة للصلاحيات" : "Role-scoped human handling"
      }
      bodyClassName={styles.content}
    >
      <div className={styles.emergency}>
        <span className={styles.emergencyIcon}>999</span>
        <div>
          <b>
            {ar
              ? "ليست أداة فرز سريري أو إرسال طوارئ"
              : "No clinical triage or emergency dispatch"}
          </b>
          <p>
            {ar
              ? "تعرض هذه المساحة ملاحظات للمراجعة البشرية الموثقة. لا تنفذ فرزاً آلياً أو إرسالاً للطوارئ أو إخطاراً لمقدم الخدمة أو جهة تنظيمية أو استرداداً أو تذكرة خارجية."
              : "This workspace presents concerns for accountable human review. It performs no automatic clinical triage, emergency dispatch, provider or regulator notification, compensation/refund, or external ticket creation."}
          </p>
        </div>
      </div>
      {message && (
        <p className={styles.status} role="status">
          {message}
        </p>
      )}
      {error && (
        <p className={`${styles.status} ${styles.error}`} role="alert">
          {error}
        </p>
      )}
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div>
            <span className={styles.eyebrow}>
              {ar ? "حوكمة مجمعة" : "Aggregate governance"}
            </span>
            <h2>{ar ? "وضع القوائم" : "Queue posture"}</h2>
          </div>
          <span className={styles.pill}>
            {data?.visibility.replaceAll("_", " ")}
          </span>
        </div>
        <div className={styles.metrics}>
          {Object.entries(data?.metrics ?? {}).map(([key, value]) => (
            <div className={styles.metric} key={key}>
              <b>{value}</b>
              <span>{key.replaceAll(/([A-Z])/g, " $1")}</span>
            </div>
          ))}
        </div>
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div>
            <span className={styles.eyebrow}>
              {ar ? "قوائم محمية" : "Protected queues"}
            </span>
            <h2>{ar ? "الملاحظات النشطة" : "Active concerns"}</h2>
          </div>
          <div className={styles.queueTabs}>
            <button
              type="button"
              className={`${styles.queueTab} ${queueFilter === "all" ? styles.queueTabActive : ""}`}
              onClick={() => setQueueFilter("all")}
            >
              {ar ? "الكل" : "All"}
            </button>
            {data?.accessibleQueues.map((queue) => (
              <button
                type="button"
                key={queue}
                className={`${styles.queueTab} ${queueFilter === queue ? styles.queueTabActive : ""}`}
                onClick={() => setQueueFilter(queue)}
              >
                {queueLabel(queue)}
              </button>
            ))}
          </div>
        </div>
        {data?.role === "security_auditor" ? (
          <div className={styles.empty}>
            {ar
              ? "يقتصر دور مدقق الأمن على المقاييس المجمعة واختبارات التحقق؛ لا يمكنه رؤية سرد الملاحظة."
              : "The security auditor is limited to aggregate metrics and assurance rehearsals; complaint narratives are not visible."}
          </div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            {ar
              ? "لا توجد ملاحظات ضمن القوائم المصرح بها."
              : "No concerns are waiting in your authorized queues."}
          </div>
        ) : (
          <div className={styles.queue}>
            {visible.map((item) => (
              <article className={styles.queueCard} key={item.id}>
                <header>
                  <div>
                    <span className={styles.reference}>{item.reference}</span>
                    <h3>{item.subject}</h3>
                    <span className={styles.meta}>
                      {queueLabel(item.queue)} ·{" "}
                      {item.severity.replaceAll("_", " ")} ·{" "}
                      {new Date(item.submittedAt).toLocaleString(
                        ar ? "ar-QA" : "en-QA",
                      )}
                    </span>
                  </div>
                  <span className={styles.pill}>
                    {item.status.replaceAll("_", " ")}
                  </span>
                </header>
                <div className={styles.details}>
                  <b>{ar ? "السرد الخاص" : "Private account"}</b>
                  <p>{item.narrative}</p>
                  <b>{ar ? "النتيجة المطلوبة" : "Requested outcome"}</b>
                  <p>{item.desiredOutcome}</p>
                </div>
                {item.submissions.slice(1).map((submission) => (
                  <div className={styles.details} key={submission.id}>
                    <b>{ar ? "معلومات إضافية" : "Additional information"}</b>
                    <p>{submission.details}</p>
                    <span className={styles.meta}>
                      {new Date(submission.createdAt).toLocaleString(
                        ar ? "ar-QA" : "en-QA",
                      )}
                    </span>
                  </div>
                ))}
                <div className={styles.adminForm}>
                  <label className={styles.field}>
                    {ar
                      ? "الشدة التي حددها المراجع"
                      : "Human-assessed severity"}
                    <select
                      value={
                        severity[item.id] ??
                        (item.severity === "unassessed"
                          ? "routine"
                          : item.severity)
                      }
                      onChange={(event) =>
                        setSeverity((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                    >
                      <option value="routine">Routine</option>
                      <option value="priority">Priority</option>
                      <option value="high">High</option>
                    </select>
                  </label>
                  <label className={styles.field}>
                    {ar ? "رمز السبب" : "Reason code"}
                    <input
                      value={reason[item.id] ?? ""}
                      onChange={(event) =>
                        setReason((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      maxLength={128}
                      placeholder="human_review_completed"
                    />
                  </label>
                  {data?.role === "platform_admin" && (
                    <label className={styles.field}>
                      {ar ? "القائمة" : "Protected queue"}
                      <select
                        value={routeQueue[item.id] ?? item.queue}
                        onChange={(event) =>
                          setRouteQueue((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                      >
                        <option value="service">Service</option>
                        <option value="privacy">Privacy</option>
                        <option value="clinical_safety">Clinical safety</option>
                      </select>
                    </label>
                  )}
                  <label className={`${styles.field} ${styles.wide}`}>
                    {ar
                      ? "ملخص الحل للمريض"
                      : "Resolution summary for the patient"}
                    <textarea
                      className={styles.short}
                      value={resolution[item.id] ?? ""}
                      onChange={(event) =>
                        setResolution((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      maxLength={1000}
                    />
                  </label>
                  <div className={styles.actions}>
                    {item.status === "submitted" && (
                      <button
                        className={styles.primary}
                        type="button"
                        disabled={busy || !reason[item.id]?.trim()}
                        onClick={() =>
                          void act(
                            {
                              action: "acknowledge",
                              complaintId: item.id,
                              version: item.version,
                              severity: severity[item.id] ?? "routine",
                              reasonCode: reason[item.id],
                            },
                            ar
                              ? "تم بدء المراجعة البشرية."
                              : "Human review started.",
                          )
                        }
                      >
                        {ar ? "إقرار وبدء المراجعة" : "Acknowledge & review"}
                      </button>
                    )}
                    {!item.assignedToCurrentUser && (
                      <button
                        className={styles.secondary}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void act(
                            {
                              action: "assign_to_me",
                              complaintId: item.id,
                              version: item.version,
                            },
                            ar
                              ? "تم إسناد الملاحظة إليك."
                              : "Concern assigned to you.",
                          )
                        }
                      >
                        {ar ? "إسناد إليّ" : "Assign to me"}
                      </button>
                    )}
                    {data?.role === "platform_admin" && (
                      <button
                        className={styles.secondary}
                        type="button"
                        disabled={busy || !reason[item.id]?.trim()}
                        onClick={() =>
                          void act(
                            {
                              action: "route",
                              complaintId: item.id,
                              version: item.version,
                              queue: routeQueue[item.id] ?? item.queue,
                              severity:
                                severity[item.id] ??
                                (item.severity === "unassessed"
                                  ? "routine"
                                  : item.severity),
                              reasonCode: reason[item.id],
                            },
                            ar
                              ? "تم تسجيل قرار التوجيه."
                              : "Routing decision recorded.",
                          )
                        }
                      >
                        {ar ? "تسجيل التوجيه" : "Record routing"}
                      </button>
                    )}
                    {item.status === "under_review" &&
                      item.assignedToCurrentUser && (
                        <>
                          <button
                            className={styles.secondary}
                            type="button"
                            disabled={busy || !reason[item.id]?.trim()}
                            onClick={() =>
                              void act(
                                {
                                  action: "request_information",
                                  complaintId: item.id,
                                  version: item.version,
                                  reasonCode: reason[item.id],
                                },
                                ar
                                  ? "تم طلب معلومات إضافية."
                                  : "Additional information requested.",
                              )
                            }
                          >
                            {ar ? "طلب معلومات" : "Request information"}
                          </button>
                          <button
                            className={styles.primary}
                            type="button"
                            disabled={
                              busy ||
                              !reason[item.id]?.trim() ||
                              (resolution[item.id]?.trim().length ?? 0) < 12
                            }
                            onClick={() =>
                              void act(
                                {
                                  action: "resolve",
                                  complaintId: item.id,
                                  version: item.version,
                                  reasonCode: reason[item.id],
                                  resolutionSummary: resolution[item.id],
                                },
                                ar
                                  ? "تم تسجيل الحل البشري."
                                  : "Human resolution recorded.",
                              )
                            }
                          >
                            {ar ? "تسجيل الحل" : "Record resolution"}
                          </button>
                        </>
                      )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div>
            <span className={styles.eyebrow}>
              {ar ? "ضمان اصطناعي" : "Synthetic assurance"}
            </span>
            <h2>
              {ar ? "اختبار بلا آثار جانبية" : "Zero-side-effect rehearsal"}
            </h2>
          </div>
          <button
            className={styles.primary}
            type="button"
            disabled={
              busy ||
              !["platform_admin", "security_auditor"].includes(data?.role ?? "")
            }
            onClick={() =>
              void act(
                { action: "run_rehearsal" },
                ar
                  ? "اكتمل اختبار 20 سيناريو."
                  : "20-scenario rehearsal completed.",
              )
            }
          >
            {ar ? "تشغيل 20 سيناريو" : "Run 20 scenarios"}
          </button>
        </div>
        <p className={styles.muted}>
          {ar
            ? "يتحقق من الملكية والفصل بين القوائم وتعارض الإصدارات ومنع الفرز السريري والإرسال والإخطارات الخارجية والتعويضات."
            : "Validates ownership, queue separation, version conflicts, and the prevention of clinical triage, dispatch, external notifications, regulator submissions, refunds, and ticketing."}
        </p>
        <div className={styles.rehearsals}>
          {data?.rehearsals.map((item) => (
            <div className={styles.rehearsal} key={item.id}>
              <b>{item.result}</b>
              <span className={styles.meta}>
                {item.scenarioCount} scenarios ·{" "}
                {new Date(item.executedAt).toLocaleString(
                  ar ? "ar-QA" : "en-QA",
                )}
              </span>
            </div>
          ))}
        </div>
      </section>
    </AdminOperationsWorkspace>
  );
}
