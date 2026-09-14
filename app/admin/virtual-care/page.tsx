"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
type Rehearsal = {
  id: string;
  rehearsalVersion: string;
  scenarioCount: number;
  passedScenarios: number;
  failedScenarios: number;
  mediaSessionsCreated: number;
  externalMessagesSent: number;
  result: string;
  executedAt: string;
};
type Data = {
  role: string;
  metrics: {
    sessions: number;
    readyPatients: number;
    waiting: number;
    fallbacks: number;
    mediaSessionsCreated: number;
  };
  rehearsals: Rehearsal[];
  runtime: {
    mediaRuntime: boolean;
    externalFallback: boolean;
    clinicalProtocol: boolean;
  };
};
async function request(init?: RequestInit) {
  const response = await fetch("/api/admin/virtual-care", {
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
    window.location.assign("/sign-in?redirect_url=/admin/virtual-care");
    throw new Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined)
    throw new Error(
      payload.message ||
        payload.error ||
        "Virtual-care governance is unavailable",
    );
  return payload.data;
}
export default function AdminVirtualCare() {
  const { lang } = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData((await request()) as Data);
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
      await request({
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
          ? "جاهزية قابلة للقياس، تشغيل معطل"
          : "Measurable readiness. Runtime disabled."
      }
      eyebrow={ar ? "حوكمة قبل التشغيل" : "GOVERN BEFORE ACTIVATION"}
      summary={
        <><b>{ar ? "أساس اصطناعي" : "Synthetic foundation"}</b>
          <span>
            {ar
              ? "راقب مؤشرات التشغيل المحلية وشغّل مجموعة سلامة اصطناعية من ثمانية سيناريوهات قبل أي قرار تفعيل."
              : "Monitor local operational evidence and run an eight-scenario synthetic safety suite before any activation decision."}
          </span>
          <p>
            {ar
              ? "لا تنشئ البروفات وسائط أو رسائل خارجية."
              : "Rehearsals create no media or external messages."}
          </p>
        </>
      }
      bodyClassName="virtual-provider-workspace"
    >
      {error && <div className="virtual-alert error">{error}</div>}
      <section className="virtual-provider-metrics">
        {data &&
          Object.entries(data.metrics).map(([key, value]) => (
            <article key={key}>
              <b>{value}</b>
              <span>{key.replaceAll(/([A-Z])/g, " $1").toLowerCase()}</span>
            </article>
          ))}
      </section>
      <section className="virtual-governance-grid">
        <article>
          <div>
            <p>{ar ? "بوابات التشغيل" : "RUNTIME GATES"}</p>
            <h2>
              {ar
                ? "ثلاثة قرارات منفصلة"
                : "Three separate activation decisions"}
            </h2>
          </div>
          {[
            ["mediaRuntime", "Video/media provider", "مزود الفيديو والوسائط"],
            [
              "clinicalProtocol",
              "Clinical suitability protocol",
              "بروتوكول الملاءمة السريرية",
            ],
            [
              "externalFallback",
              "External fallback delivery",
              "الإرسال الخارجي للمسار البديل",
            ],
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
          <div>
            <p>{ar ? "بروفة السلامة" : "SAFETY REHEARSAL"}</p>
            <h2>
              {ar ? "ثمانية سيناريوهات اصطناعية" : "Eight synthetic scenarios"}
            </h2>
          </div>
          <ul>
            <li>
              {ar
                ? "ملكية المريض ومقدم الرعاية"
                : "Patient and provider ownership"}
            </li>
            <li>
              {ar ? "حدود وقت غرفة الانتظار" : "Waiting-room time boundary"}
            </li>
            <li>
              {ar ? "فشل الجهاز والاتصال" : "Device and connectivity failure"}
            </li>
            <li>
              {ar
                ? "تصعيد السلامة دون رسالة سريرية"
                : "Safety escalation without clinical messaging"}
            </li>
            <li>
              {ar
                ? "صفر جلسات وسائط ورسائل خارجية"
                : "Zero media sessions and external messages"}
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
      <section className="virtual-rehearsals">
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
            <em>0 media · 0 external</em>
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
