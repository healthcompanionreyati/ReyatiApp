"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { reyatiDate, reyatiNumber } from "@/lib/reyati-i18n";

type Event = {
  id: string;
  action: string;
  note: string;
  actorName: string;
  createdAt: string;
};
type Run = {
  id: string;
  reference: string;
  preparedByUserId: string;
  preparedByName: string;
  reviewerName: string | null;
  environment: string;
  platform: string;
  sampleWindowStartedAt: string;
  sampleWindowEndedAt: string;
  evidenceReference: string;
  approvedPolicyCount: number;
  freshValidationCount: number;
  runtimeLogsAvailable: boolean;
  webAnalyticsConfigured: boolean;
  speedInsightsConfigured: boolean;
  securityAlertRouteVerified: boolean;
  prohibitedFieldsDetected: number;
  externalSystemsContacted: number;
  status: string;
  reviewNote: string | null;
  version: number;
  createdAt: string;
  events: Event[];
};
type Data = {
  role: string;
  currentUserId: string;
  posture: {
    platform: string;
    productionEnvironment: boolean;
    runtimeLogsAvailable: boolean;
    webAnalyticsConfigured: boolean;
    speedInsightsConfigured: boolean;
    securityAlertRoute: string;
    externalTelemetryExportEnabled: boolean;
  };
  prerequisites: {
    approvedPolicyCount: number;
    freshValidationCount: number;
    requiredPolicyCount: number;
    validationWindowDays: number;
  };
  runs: Run[];
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/monitoring-acceptance", {
    credentials: "same-origin",
    ...init,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: unknown;
    message?: string;
    error?: string;
  };
  if (response.status === 401) {
    window.location.assign(
      `/sign-in?redirect_url=${encodeURIComponent("/admin/monitoring-acceptance")}`,
    );
    throw new Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined)
    throw new Error(
      payload.message ||
        payload.error ||
        "Monitoring acceptance workspace unavailable",
    );
  return payload.data;
}
const localDateTime = (offsetMinutes = 0) => {
  const date = new Date(Date.now() + offsetMinutes * 60_000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function MonitoringAcceptanceCentre() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function load() {
    const next = (await api()) as Data;
    setData(next);
    setSelectedId((current) => current || next.runs[0]?.id || "");
  }
  useEffect(() => {
    let active = true;
    api()
      .then((value) => {
        if (!active) return;
        const next = value as Data;
        setData(next);
        setSelectedId(next.runs[0]?.id || "");
      })
      .catch((caught) => {
        if (active)
          setError(
            caught instanceof Error
              ? caught.message
              : "Monitoring acceptance workspace unavailable",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const selected = useMemo(
    () => data?.runs.find((run) => run.id === selectedId) ?? null,
    [data, selectedId],
  );
  const prerequisitesReady = Boolean(
    data &&
      data.prerequisites.approvedPolicyCount ===
        data.prerequisites.requiredPolicyCount &&
      data.prerequisites.freshValidationCount ===
        data.prerequisites.requiredPolicyCount,
  );
  const verified =
    data?.runs.filter((run) => run.status === "verified").length ?? 0;
  async function submit(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setNotice(
        ar
          ? "تم تسجيل دليل المراقبة وتحديث الجاهزية."
          : "Monitoring evidence recorded and readiness recalculated.",
      );
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The evidence could not be recorded",
      );
    } finally {
      setBusy(false);
    }
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit({
      operation: "create",
      sampleWindowStartedAt: form.get("sampleWindowStartedAt"),
      sampleWindowEndedAt: form.get("sampleWindowEndedAt"),
      evidenceReference: form.get("evidenceReference"),
      runtimeLogsObserved: form.get("runtimeLogsObserved") === "on",
      securityAlertRouteObserved:
        form.get("securityAlertRouteObserved") === "on",
    });
  }
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    void submit({
      operation: "review",
      runId: selected.id,
      version: selected.version,
      action: form.get("action"),
      note: form.get("note"),
    });
  }
  const checks = data
    ? [
        {
          label: ar ? "سجلات وقت التشغيل" : "Runtime logs",
          pass: data.posture.runtimeLogsAvailable,
        },
        {
          label: ar ? "تحليلات الويب" : "Web Analytics",
          pass: data.posture.webAnalyticsConfigured,
        },
        {
          label: ar ? "مؤشرات السرعة" : "Speed Insights",
          pass: data.posture.speedInsightsConfigured,
        },
        {
          label: ar ? "مسار تنبيه داخلي" : "In-app alert route",
          pass: data.posture.securityAlertRoute === "durable_in_app",
        },
      ]
    : [];
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "قبول مراقبة الإنتاج" : "Production Monitoring Acceptance"}
      eyebrow="FIRST-PARTY MONITORING"
      summary={
        <><b>{ar ? "لا بيانات مرضى" : "No patient data"}</b>
          <span>
            {ar
              ? "أثبت سجلات وقت التشغيل والتحليلات والأداء ومسار التنبيه، ثم افصل الإعداد عن المراجعة المستقلة."
              : "Prove runtime logs, analytics, performance, and alert routing, then separate preparation from independent review."}
          </span>
          <button type="button" onClick={() => void load()}>
            ↻ {ar ? "تحديث" : "Refresh"}
          </button>
          <p>
            {ar
              ? "يسجل هذا المركز مراجع مشفرة ونتائج اصطناعية فقط. لا تدخل عنواناً أو مفتاحاً أو حمولة قياس."
              : "This centre stores coded references and synthetic outcomes only. Never enter an endpoint, key, or telemetry payload."}
          </p>
        </>
      }
      actions={
        <>
          <ActionLink href="/notifications" variant="quiet">
            ●
          </ActionLink>
        </>
      }
      bodyClassName="monitoring-workspace"
    >
      <section className="monitoring-summary">
        <article>
          <b>{reyatiNumber(verified, lang)}</b>
          <span>{ar ? "قبول موثق" : "verified acceptances"}</span>
        </article>
        <article>
          <b>
            {data
              ? `${data.prerequisites.approvedPolicyCount}/${data.prerequisites.requiredPolicyCount}`
              : "—"}
          </b>
          <span>{ar ? "سياسات معتمدة" : "approved policies"}</span>
        </article>
        <article>
          <b>
            {data
              ? `${data.prerequisites.freshValidationCount}/${data.prerequisites.requiredPolicyCount}`
              : "—"}
          </b>
          <span>{ar ? "اختبارات تنقيح حديثة" : "fresh redaction tests"}</span>
        </article>
        <div>
          <b>
            {data?.posture.productionEnvironment
              ? ar
                ? "بيئة إنتاج Vercel"
                : "Vercel production detected"
              : ar
                ? "ليست بيئة الإنتاج"
                : "Not the production runtime"}
          </b>
          <p>
            {ar
              ? "تظل بوابة الجاهزية مغلقة حتى يراجع شخص آخر دليلاً كاملاً وحديثاً."
              : "The readiness gate remains closed until another operator verifies complete, recent evidence."}
          </p>
        </div>
      </section>
      {loading && (
        <div className="monitoring-state">
          {ar
            ? "جارٍ تحميل سجل المراقبة المحمي…"
            : "Loading the protected monitoring register…"}
        </div>
      )}
      {error && (
        <div className="monitoring-alert error">
          <span>{error}</span>
          <button onClick={() => setError("")}>×</button>
        </div>
      )}
      {notice && (
        <div className="monitoring-alert success">
          <span>✓ {notice}</span>
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}
      {data && (
        <>
          <section className="monitoring-checks">
            {checks.map((check) => (
              <article
                key={check.label}
                className={check.pass ? "pass" : "blocked"}
              >
                <span>{check.pass ? "✓" : "!"}</span>
                <div>
                  <b>{check.label}</b>
                  <small>
                    {check.pass
                      ? ar
                        ? "مكتشف من الخادم"
                        : "Server-derived"
                      : ar
                        ? "غير متاح"
                        : "Unavailable"}
                  </small>
                </div>
              </article>
            ))}
          </section>
          <section className="monitoring-grid">
            <div>
              <form className="monitoring-form" onSubmit={create}>
                <p>30-DAY EVIDENCE WINDOW</p>
                <h2>
                  {ar ? "إرسال دليل القبول" : "Submit acceptance evidence"}
                </h2>
                <div className="monitoring-pair">
                  <label>
                    {ar ? "بداية النافذة" : "Window started"}
                    <input
                      name="sampleWindowStartedAt"
                      type="datetime-local"
                      defaultValue={localDateTime(-60)}
                      required
                    />
                  </label>
                  <label>
                    {ar ? "نهاية النافذة" : "Window ended"}
                    <input
                      name="sampleWindowEndedAt"
                      type="datetime-local"
                      defaultValue={localDateTime()}
                      required
                    />
                  </label>
                </div>
                <label>
                  {ar ? "مرجع دليل مشفر" : "Coded evidence reference"}
                  <input
                    name="evidenceReference"
                    pattern="[A-Za-z0-9][A-Za-z0-9._:/-]{5,159}"
                    placeholder="VERCEL-LOGS-20260824-A1"
                    required
                  />
                  <small>
                    {ar
                      ? "لا تستخدم عنوان URL أو بريداً أو رمزاً أو مفتاحاً."
                      : "No URL, email, token, secret, or key."}
                  </small>
                </label>
                <label className="monitoring-confirm">
                  <input name="runtimeLogsObserved" type="checkbox" required />
                  <span>
                    {ar
                      ? "شاهدت أحداث Qivaya المنظمة في سجلات وقت تشغيل Vercel خلال هذه النافذة."
                      : "I observed Qivaya structured events in Vercel Runtime Logs during this window."}
                  </span>
                </label>
                <label className="monitoring-confirm">
                  <input
                    name="securityAlertRouteObserved"
                    type="checkbox"
                    required
                  />
                  <span>
                    {ar
                      ? "تحققت من وصول تدريب أمني اصطناعي عبر مسار التنبيه الداخلي الدائم."
                      : "I verified a synthetic security drill through the durable in-app alert route."}
                  </span>
                </label>
                <button
                  disabled={
                    busy ||
                    data.role !== "platform_admin" ||
                    !data.posture.productionEnvironment ||
                    !prerequisitesReady
                  }
                >
                  {busy
                    ? ar
                      ? "جارٍ الإرسال…"
                      : "Submitting…"
                    : data.role !== "platform_admin"
                      ? ar
                        ? "عرض تدقيق فقط"
                        : "Audit-only view"
                      : !data.posture.productionEnvironment
                        ? ar
                          ? "استخدم موقع الإنتاج"
                          : "Use the production site"
                        : !prerequisitesReady
                          ? ar
                            ? "أكمل المتطلبات أولاً"
                            : "Complete prerequisites first"
                          : ar
                            ? "إرسال للمراجعة"
                            : "Submit for independent review"}
                </button>
              </form>
              <section className="monitoring-list">
                <div>
                  <h2>{ar ? "سجل القبول" : "Acceptance register"}</h2>
                  <span>{data.runs.length}</span>
                </div>
                {data.runs.length === 0 ? (
                  <p className="monitoring-state">
                    {ar
                      ? "لم يُسجل دليل إنتاج بعد."
                      : "No production monitoring evidence has been submitted yet."}
                  </p>
                ) : (
                  data.runs.map((run) => (
                    <button
                      key={run.id}
                      className={selectedId === run.id ? "active" : ""}
                      onClick={() => setSelectedId(run.id)}
                    >
                      <span>◉</span>
                      <div>
                        <b>{run.reference}</b>
                        <small>
                          {run.preparedByName} ·{" "}
                          {reyatiDate(run.createdAt, lang, {
                            dateStyle: "medium",
                          })}
                        </small>
                      </div>
                      <i className={run.status}>
                        {run.status.replaceAll("_", " ")}
                      </i>
                    </button>
                  ))
                )}
              </section>
            </div>
            <aside className="monitoring-detail">
              {selected ? (
                <>
                  <div className="monitoring-detail-head">
                    <span>◉</span>
                    <div>
                      <p>{selected.reference}</p>
                      <h2>
                        {ar
                          ? "دليل مراقبة الإنتاج"
                          : "Production monitoring evidence"}
                      </h2>
                      <small>
                        {selected.preparedByName} ·{" "}
                        {selected.platform.replaceAll("_", " ")}
                      </small>
                    </div>
                    <i className={selected.status}>
                      {selected.status.replaceAll("_", " ")}
                    </i>
                  </div>
                  <dl>
                    <div>
                      <dt>{ar ? "النافذة" : "Sample window"}</dt>
                      <dd>
                        {reyatiDate(selected.sampleWindowStartedAt, lang, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}{" "}
                        –{" "}
                        {reyatiDate(selected.sampleWindowEndedAt, lang, {
                          timeStyle: "short",
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt>{ar ? "مرجع الدليل" : "Evidence reference"}</dt>
                      <dd>{selected.evidenceReference}</dd>
                    </div>
                    <div>
                      <dt>
                        {ar
                          ? "السياسات / الاختبارات"
                          : "Policies / validations"}
                      </dt>
                      <dd>
                        {selected.approvedPolicyCount}/3 ·{" "}
                        {selected.freshValidationCount}/3
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {ar
                          ? "الحقول المحظورة / الأنظمة الخارجية"
                          : "Prohibited fields / external systems"}
                      </dt>
                      <dd>
                        {selected.prohibitedFieldsDetected} /{" "}
                        {selected.externalSystemsContacted}
                      </dd>
                    </div>
                    {selected.reviewerName && (
                      <div>
                        <dt>{ar ? "المراجع" : "Reviewer"}</dt>
                        <dd>{selected.reviewerName}</dd>
                      </div>
                    )}
                  </dl>
                  {selected.status === "pending_review" &&
                  selected.preparedByUserId !== data.currentUserId ? (
                    <form onSubmit={review}>
                      <label>
                        {ar ? "ملاحظة مراجعة منقحة" : "Redacted review note"}
                        <textarea
                          name="note"
                          minLength={12}
                          maxLength={1200}
                          required
                          defaultValue={
                            ar
                              ? "راجعت نافذة الإنتاج والمرجع ونتائج التنقيح ومسار التنبيه بشكل مستقل."
                              : "Independently reviewed the production window, coded evidence, redaction results, and alert route."
                          }
                        />
                      </label>
                      <div className="monitoring-actions">
                        <button name="action" value="verify" disabled={busy}>
                          {ar ? "توثيق الدليل" : "Verify evidence"}
                        </button>
                        <button
                          className="danger"
                          name="action"
                          value="reject"
                          disabled={busy}
                        >
                          {ar ? "رفض" : "Reject"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="monitoring-state">
                      {selected.status === "pending_review"
                        ? ar
                          ? "بانتظار مراجع مستقل؛ لا يستطيع المعد مراجعة عمله."
                          : "Awaiting an independent reviewer; the preparer cannot review their own work."
                        : selected.reviewNote ||
                          (ar ? "اكتملت المراجعة." : "Review completed.")}
                    </div>
                  )}
                  <section className="monitoring-timeline">
                    <h3>
                      {ar
                        ? "سجل دليل غير قابل للتغيير"
                        : "Immutable evidence trail"}
                    </h3>
                    {selected.events.map((event) => (
                      <article key={event.id}>
                        <span>•</span>
                        <div>
                          <b>{event.action.replaceAll("_", " ")}</b>
                          <p>{event.note}</p>
                          <small>
                            {event.actorName} ·{" "}
                            {reyatiDate(event.createdAt, lang, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </small>
                        </div>
                      </article>
                    ))}
                  </section>
                </>
              ) : (
                <div className="monitoring-state">
                  {ar
                    ? "اختر سجلاً لمراجعته."
                    : "Select an acceptance run to review it."}
                </div>
              )}
            </aside>
          </section>
        </>
      )}
    </AdminOperationsWorkspace>
  );
}
