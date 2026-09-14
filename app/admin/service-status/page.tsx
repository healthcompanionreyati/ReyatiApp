"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/care-operations.module.css";
type Notice = {
  id: string;
  component: string;
  severity: string;
  status: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  impactEn: string;
  impactAr: string;
  guidanceEn: string;
  guidanceAr: string;
  startedAt: string;
  nextUpdateAt: string | null;
  version: number;
  preparedByUserId: string;
};
type Data = {
  role: string;
  aggregateOnly: boolean;
  metrics: Record<string, number>;
  notices: Notice[];
  components: string[];
  severities: string[];
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const initial = {
  component: "appointments",
  severity: "degraded",
  titleEn: "",
  titleAr: "",
  summaryEn: "",
  summaryAr: "",
  impactEn: "",
  impactAr: "",
  guidanceEn: "",
  guidanceAr: "",
  startedAt: "",
  nextUpdateAt: "",
};
const label = (v: string) => v.replaceAll("_", " ");
export default function AdminServiceStatusPage() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null),
    [draft, setDraft] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/service-status", { cache: "no-store" }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load governance workspace.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load governance workspace.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, success: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/admin/service-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw new Error(p.message ?? "Action failed.");
      setMessage(success);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    await post(
      {
        action: "create_draft",
        ...draft,
        startedAt: new Date(draft.startedAt).toISOString(),
        nextUpdateAt: draft.nextUpdateAt
          ? new Date(draft.nextUpdateAt).toISOString()
          : null,
      },
      ar ? "حُفظت المسودة." : "Private draft saved.",
    );
    setDraft(initial);
  };
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "اتصالات حالة الخدمة" : "Service-status communications"}
      description={
        ar
          ? "إنشاء ومراجعة ونشر تحديثات تشغيلية آمنة بفصل واضح للأدوار."
          : "Prepare, independently review, publish, and close sanitized operational notices."
      }
      eyebrow={data?.role ?? "governance"}
      summary={
        <>
          <a className={styles.secondary} href="/admin">
            {ar ? "نظرة عامة" : "Admin overview"}
          </a>
        </>
      }
      bodyClassName={styles.adminShell}
    >
      <section className={styles.boundary}>
        <b>{ar ? "حدود واضحة" : "Explicit boundaries"}</b>
        <p>
          {ar
            ? "لا نشر تلقائي، ولا مزامنة خارجية، ولا تفاصيل أمان أو مرضى، ولا ضمان للتوفر."
            : "No automatic publishing, external provider sync, security or patient detail, or availability guarantee."}
        </p>
      </section>
      {message && (
        <div className={styles.boundary} role="status">
          {message}
        </div>
      )}
      {error && (
        <div className={styles.error} role="alert">
          {error}
          <button onClick={() => void load()}>
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      )}
      {!data && !error ? (
        <div className={styles.empty}>
          {ar ? "جارٍ التحميل…" : "Loading private register…"}
        </div>
      ) : (
        data && (
          <>
            <section className={styles.metrics}>
              {Object.entries(data.metrics).map(([k, v]) => (
                <article key={k}>
                  <b>{v}</b>
                  <span>{label(k)}</span>
                </article>
              ))}
            </section>
            {!data.aggregateOnly && (
              <section className={styles.panel}>
                <div className={styles.heading}>
                  <span>{ar ? "مساحة المُعدّ" : "Maker workspace"}</span>
                  <h2>
                    {ar
                      ? "إنشاء مسودة ثنائية اللغة"
                      : "Create a bilingual draft"}
                  </h2>
                </div>
                <form className={styles.form} onSubmit={create}>
                  <label>
                    {ar ? "المكوّن" : "Component"}
                    <select
                      value={draft.component}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, component: e.target.value }))
                      }
                    >
                      {data.components.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {ar ? "الشدة" : "Severity"}
                    <select
                      value={draft.severity}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, severity: e.target.value }))
                      }
                    >
                      {data.severities.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {ar ? "بدأت" : "Started"}
                    <input
                      required
                      type="datetime-local"
                      value={draft.startedAt}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, startedAt: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "التحديث التالي" : "Next update"}
                    <input
                      type="datetime-local"
                      value={draft.nextUpdateAt}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          nextUpdateAt: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    English title
                    <input
                      required
                      minLength={5}
                      value={draft.titleEn}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, titleEn: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    العنوان العربي
                    <input
                      required
                      minLength={5}
                      dir="rtl"
                      value={draft.titleAr}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, titleAr: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    English summary
                    <textarea
                      required
                      minLength={20}
                      value={draft.summaryEn}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, summaryEn: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    الملخص العربي
                    <textarea
                      required
                      minLength={20}
                      dir="rtl"
                      value={draft.summaryAr}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, summaryAr: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    English impact
                    <textarea
                      required
                      minLength={10}
                      value={draft.impactEn}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, impactEn: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    الأثر العربي
                    <textarea
                      required
                      minLength={10}
                      dir="rtl"
                      value={draft.impactAr}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, impactAr: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    English guidance
                    <textarea
                      required
                      minLength={10}
                      value={draft.guidanceEn}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, guidanceEn: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    الإرشاد العربي
                    <textarea
                      required
                      minLength={10}
                      dir="rtl"
                      value={draft.guidanceAr}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, guidanceAr: e.target.value }))
                      }
                    />
                  </label>
                  <button className={styles.primary} disabled={busy}>
                    {ar ? "حفظ مسودة خاصة" : "Save private draft"}
                  </button>
                </form>
              </section>
            )}
            <section className={styles.panel}>
              <div className={styles.heading}>
                <span>{ar ? "دورة محكومة" : "Governed lifecycle"}</span>
                <h2>{ar ? "سجل الحالات" : "Notice register"}</h2>
              </div>
              {data.aggregateOnly ? (
                <div className={styles.empty}>
                  {ar
                    ? "هذا الدور يرى المقاييس المجمعة فقط."
                    : "This role has aggregate-only visibility."}
                </div>
              ) : !data.notices.length ? (
                <div className={styles.empty}>
                  {ar ? "لا توجد حالات بعد." : "No notices yet."}
                </div>
              ) : (
                <div className={styles.register}>
                  {data.notices.map((n) => (
                    <article className={styles.card} key={n.id}>
                      <header>
                        <span>
                          {label(n.component)} · rev {n.version}
                        </span>
                        <b className={styles.badge}>{label(n.status)}</b>
                      </header>
                      <h3>{ar ? n.titleAr : n.titleEn}</h3>
                      <p>{ar ? n.summaryAr : n.summaryEn}</p>
                      <div className={styles.actions}>
                        {["draft", "returned"].includes(n.status) && (
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "submit",
                                  noticeId: n.id,
                                  version: n.version,
                                },
                                "Submitted for independent review.",
                              )
                            }
                          >
                            Submit for review
                          </button>
                        )}
                        {n.status === "pending_review" && (
                          <>
                            <button
                              className={styles.primary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "review",
                                    decision: "approve",
                                    noticeId: n.id,
                                    version: n.version,
                                  },
                                  "Published by an independent checker.",
                                )
                              }
                            >
                              Approve & publish
                            </button>
                            <button
                              className={styles.secondary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "review",
                                    decision: "return",
                                    noticeId: n.id,
                                    version: n.version,
                                  },
                                  "Returned to author.",
                                )
                              }
                            >
                              Return
                            </button>
                          </>
                        )}
                        {n.status === "published" && (
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "resolve",
                                  noticeId: n.id,
                                  version: n.version,
                                },
                                "Condition marked resolved.",
                              )
                            }
                          >
                            Mark resolved
                          </button>
                        )}
                        {n.status === "resolved" && (
                          <button
                            className={styles.secondary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "retire",
                                  noticeId: n.id,
                                  version: n.version,
                                },
                                "History retired.",
                              )
                            }
                          >
                            Retire history
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <section className={styles.panel}>
              <div className={styles.adminHead}>
                <div>
                  <span className={styles.role}>synthetic assurance</span>
                  <h2>
                    {ar ? "اختبار بلا آثار" : "Zero-side-effect rehearsal"}
                  </h2>
                  <p>
                    {ar
                      ? "24 سيناريو اصطناعياً دون نشر أو اتصال خارجي."
                      : "24 synthetic scenarios with no publication or external request."}
                  </p>
                </div>
                <button
                  className={styles.primary}
                  disabled={busy}
                  onClick={() =>
                    void post(
                      { action: "run_rehearsal" },
                      "24-scenario rehearsal passed.",
                    )
                  }
                >
                  Run rehearsal
                </button>
              </div>
              <p className={styles.muted}>
                {data.rehearsals.length
                  ? `${data.rehearsals[0].result} · ${data.rehearsals[0].scenarioCount} scenarios · ${new Date(data.rehearsals[0].executedAt).toLocaleString()}`
                  : "No rehearsal has run yet."}
              </p>
            </section>
          </>
        )
      )}
    </AdminOperationsWorkspace>
  );
}
