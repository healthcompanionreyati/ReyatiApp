"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
type Rehearsal = {
  id: string;
  rehearsalVersion: string;
  scenarioCount: number;
  passedScenarios: number;
  appointmentsCreated: number;
  externalMessagesSent: number;
  clinicalRecordsTransferred: number;
  result: string;
};
type Data = {
  role: string;
  metrics: Record<string, number>;
  rehearsals: Rehearsal[];
  contentVisibility: string;
  runtime: Record<string, boolean>;
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/admin/referrals", {
    cache: "no-store",
    credentials: "same-origin",
    ...init,
  });
  const p = (await r.json().catch(() => ({}))) as {
    data?: unknown;
    message?: string;
    error?: string;
  };
  if (r.status === 401) {
    window.location.assign("/sign-in?redirect_url=/admin/referrals");
    throw new Error("Authentication required");
  }
  if (!r.ok || p.data === undefined)
    throw new Error(p.message || p.error || "Referral governance unavailable");
  return p.data;
}
export default function AdminReferrals() {
  const { lang } = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData((await api()) as Data);
    } catch (c) {
      setError(c instanceof Error ? c.message : "Unable to load governance");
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
    } catch (c) {
      setError(c instanceof Error ? c.message : "Unable to run rehearsal");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "قِس المسار، لا تفاصيل المريض"
          : "Measure the pathway, not the patient’s details."
      }
      eyebrow={
        ar ? "حوكمة دون مراقبة المحتوى" : "GOVERN WITHOUT CONTENT SURVEILLANCE"
      }
      summary={
        <><b>{ar?"مؤشرات فقط":"Aggregate only"}</b>
          <span>
            {ar
              ? "راقب مراحل الإحالة وشغّل بروفة سلامة اصطناعية دون إنشاء موعد أو رسالة أو نقل سجل."
              : "Monitor lifecycle stages and run a synthetic safety rehearsal without creating appointments, messages, or record transfers."}
          </span>
          <p>
            {ar
              ? "لا يظهر محتوى سبب الإحالة في هذه المساحة."
              : "Referral-reason content is never exposed here."}
          </p>
        </>
      }
      bodyClassName="referral-provider-workspace"
    >
      {error && <div className="referral-alert error">{error}</div>}
      <section className="referral-metrics">
        {data &&
          Object.entries(data.metrics).map(([key, value]) => (
            <article key={key}>
              <b>{value}</b>
              <span>{key.replaceAll("_", " ")}</span>
            </article>
          ))}
      </section>
      <section className="referral-governance">
        <article>
          <p>RUNTIME GATES</p>
          <h2>{ar ? "أربع قدرات معطلة" : "Four capabilities remain gated"}</h2>
          {[
            ["externalDelivery", "External delivery", "الإرسال الخارجي"],
            [
              "automatedRouting",
              "Automated clinical routing",
              "التوجيه السريري الآلي",
            ],
            [
              "clinicalRecordTransfer",
              "Clinical record transfer",
              "نقل السجل السريري",
            ],
            ["automaticBooking", "Automatic booking", "الحجز التلقائي"],
          ].map(([key, en, arabic]) => (
            <span key={key}>
              <i>×</i>
              <b>{ar ? arabic : en}</b>
              <em>{data?.runtime[key] ? "ACTIVE" : "GATED"}</em>
            </span>
          ))}
        </article>
        <article>
          <p>SAFETY REHEARSAL</p>
          <h2>{ar ? "عشرة سيناريوهات اصطناعية" : "Ten synthetic scenarios"}</h2>
          <ul>
            <li>
              {ar
                ? "ملكية الموعد والمريض"
                : "Appointment and patient ownership"}
            </li>
            <li>
              {ar ? "مقدمون موثقون مطابقون" : "Matching verified providers"}
            </li>
            <li>
              {ar
                ? "موافقة صريحة وحد أدنى للبيانات"
                : "Explicit consent and data minimization"}
            </li>
            <li>
              {ar
                ? "قبول ورفض وتعارض آمن"
                : "Safe acceptance, decline, and conflict"}
            </li>
            <li>
              {ar
                ? "صفر حجوزات ورسائل ونقل سجلات"
                : "Zero bookings, messages, and record transfers"}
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
      <section className="referral-rehearsals">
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
            <em>0 bookings · 0 external · 0 records</em>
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
