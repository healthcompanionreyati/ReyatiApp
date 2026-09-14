"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
type Rehearsal = {
  id: string;
  rehearsalVersion: string;
  scenarioCount: number;
  passedScenarios: number;
  messagesPersisted: number;
  externalMessagesSent: number;
  clinicalActionsCreated: number;
  result: string;
  executedAt: string;
};
type Data = {
  role: string;
  metrics: Record<string, number>;
  rehearsals: Rehearsal[];
  contentVisibility: string;
  runtime: {
    externalDelivery: boolean;
    attachments: boolean;
    clinicalAutomation: boolean;
  };
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/messaging", {
    cache: "no-store",
    credentials: "same-origin",
    ...init,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: unknown;
    message?: string;
    error?: string;
  };
  if (response.status === 401) {
    window.location.assign("/sign-in?redirect_url=/admin/messaging");
    throw new Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined)
    throw new Error(
      payload.message || payload.error || "Messaging governance is unavailable",
    );
  return payload.data;
}
export default function MessagingGovernance() {
  const { lang } = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData((await api()) as Data);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to load governance",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function run() {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_rehearsal" }),
      });
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to run rehearsal",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "حدود واضحة. أدلة قابلة للتدقيق."
          : "Clear boundaries. Auditable evidence."
      }
      eyebrow={
        ar ? "قياس دون مراقبة المحتوى" : "MEASURE WITHOUT CONTENT SURVEILLANCE"
      }
      summary={
        <><b>{ar ? "مؤشرات فقط" : "Aggregate only"}</b>
          <span>
            {ar
              ? "راقب دورة حياة المحادثات وشغّل بروفة سلامة اصطناعية دون إنشاء رسائل حقيقية."
              : "Monitor conversation lifecycle and run a synthetic safety rehearsal without creating real messages."}
          </span>
          <p>
            {ar
              ? "لا تعرض هذه المساحة محتوى الرسائل أو بيانات سريرية."
              : "This workspace exposes no message content or clinical data."}
          </p>
        </>
      }
      bodyClassName="message-provider-workspace"
    >
      {error && <div className="message-alert error">{error}</div>}
      <section className="message-metrics">
        {data &&
          Object.entries(data.metrics).map(([key, value]) => (
            <article key={key}>
              <b>{value}</b>
              <span>{key.replaceAll(/([A-Z])/g, " $1").toLowerCase()}</span>
            </article>
          ))}
      </section>
      <section className="message-governance">
        <article>
          <p>{ar ? "بوابات التشغيل" : "RUNTIME GATES"}</p>
          <h2>{ar ? "ثلاث قدرات معطلة" : "Three capabilities remain gated"}</h2>
          {[
            [
              "externalDelivery",
              "External email/SMS delivery",
              "الإرسال الخارجي",
            ],
            ["attachments", "Message attachments", "مرفقات الرسائل"],
            ["clinicalAutomation", "Clinical automation", "الأتمتة السريرية"],
          ].map(([key, en, arabic]) => (
            <span key={key}>
              <i>×</i>
              <b>{ar ? arabic : en}</b>
              <em>
                {data?.runtime[key as keyof Data["runtime"]]
                  ? "ACTIVE"
                  : "GATED"}
              </em>
            </span>
          ))}
        </article>
        <article>
          <p>{ar ? "بروفة السلامة" : "SAFETY REHEARSAL"}</p>
          <h2>{ar ? "عشرة سيناريوهات اصطناعية" : "Ten synthetic scenarios"}</h2>
          <ul>
            <li>
              {ar
                ? "ملكية المريض ومقدم الرعاية"
                : "Patient and provider ownership"}
            </li>
            <li>
              {ar ? "حدود الموعد والوقت" : "Appointment and time boundaries"}
            </li>
            <li>{ar ? "منع رسائل الطوارئ" : "Emergency-message prevention"}</li>
            <li>
              {ar
                ? "الإغلاق والتعارض المتفائل"
                : "Closure and optimistic conflict"}
            </li>
            <li>
              {ar
                ? "صفر رسائل أو إجراءات سريرية"
                : "Zero messages or clinical actions"}
            </li>
          </ul>
          <button
            disabled={busy || data?.role !== "platform_admin"}
            onClick={() => void run()}
          >
            {busy
              ? ar
                ? "جارٍ التشغيل…"
                : "Running…"
              : ar
                ? "تشغيل البروفة الكاملة"
                : "Run complete rehearsal"}
          </button>
        </article>
      </section>
      <section className="message-rehearsals">
        <div>
          <h2>{ar ? "سجل البروفات" : "Rehearsal ledger"}</h2>
          <span>{data?.rehearsals.length ?? 0}</span>
        </div>
        {data?.rehearsals.map((item) => (
          <article key={item.id}>
            <b>{item.result.toUpperCase()}</b>
            <span>{item.rehearsalVersion}</span>
            <small>
              {item.passedScenarios}/{item.scenarioCount} scenarios
            </small>
            <em>0 messages · 0 external · 0 clinical</em>
          </article>
        ))}
        {data && !data.rehearsals.length && (
          <p>
            {ar ? "لم تُشغّل أي بروفة بعد." : "No rehearsal has been run yet."}
          </p>
        )}
      </section>
    </AdminOperationsWorkspace>
  );
}
