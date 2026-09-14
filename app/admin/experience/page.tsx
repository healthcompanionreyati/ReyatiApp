"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
type Insight = {
  thresholdMet: boolean;
  responseCount: number | null;
  minimumResponses: number;
  averages: Record<string, number> | null;
};
type Rehearsal = {
  id: string;
  rehearsalVersion: string;
  scenarioCount: number;
  passedScenarios: number;
  responsesCreated: number;
  providerActionsCreated: number;
  externalExports: number;
  result: string;
};
type Data = {
  role: string;
  preVisit: Insight;
  postVisit: Insight;
  withdrawnCount: number;
  rehearsals: Rehearsal[];
  runtime: Record<string, boolean>;
  contentVisibility: string;
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/admin/experience", {
      cache: "no-store",
      credentials: "same-origin",
      ...init,
    }),
    p = (await r.json().catch(() => ({}))) as {
      data?: unknown;
      message?: string;
      error?: string;
    };
  if (r.status === 401) {
    window.location.assign("/sign-in?redirect_url=/admin/experience");
    throw new Error("Authentication required");
  }
  if (!r.ok || p.data === undefined)
    throw new Error(
      p.message || p.error || "Experience governance unavailable",
    );
  return p.data;
}
export default function AdminExperience() {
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
        ar ? "قِس التجربة. احمِ الثقة." : "Measure experience. Protect trust."
      }
      eyebrow={
        ar
          ? "تحسين دون مراقبة الأفراد"
          : "IMPROVE WITHOUT INDIVIDUAL SURVEILLANCE"
      }
      summary={
        <><b>{ar?"مؤشرات مجمعة فقط":"Aggregate signals only"}</b>
          <span>
            {ar
              ? "راجع مؤشرات مجمعة وشغّل بروفة خصوصية اصطناعية دون إنشاء ردود حقيقية أو إجراءات ضد مقدمي الرعاية."
              : "Review aggregate signals and rehearse privacy controls without creating real responses or provider actions."}
          </span>
          <p>
            {ar
              ? "لا أسماء، ولا محتوى حر، ولا نتائج خاصة بمريض أو مقدم رعاية."
              : "No names, free text, or patient- or provider-level results."}
          </p>
        </>
      }
      bodyClassName="experience-workspace"
    >
      {error && <div className="experience-alert error">{error}</div>}
      <section className="experience-admin-metrics">
        <article>
          <span>
            {data?.preVisit.thresholdMet ? data.preVisit.responseCount : "—"}
          </span>
          <b>{ar ? "ردود ما قبل الزيارة" : "Pre-visit responses"}</b>
          <small>
            {data?.preVisit.thresholdMet
              ? "THRESHOLD MET"
              : "PRIVACY PROTECTED"}
          </small>
        </article>
        <article>
          <span>
            {data?.postVisit.thresholdMet ? data.postVisit.responseCount : "—"}
          </span>
          <b>{ar ? "ردود ما بعد الزيارة" : "Post-visit responses"}</b>
          <small>
            {data?.postVisit.thresholdMet
              ? "THRESHOLD MET"
              : "PRIVACY PROTECTED"}
          </small>
        </article>
        <article>
          <span>{data?.withdrawnCount ?? 0}</span>
          <b>{ar ? "ردود مسحوبة" : "Withdrawn responses"}</b>
          <small>EXCLUDED FROM INSIGHTS</small>
        </article>
      </section>
      <section className="experience-governance">
        <article>
          <p>RUNTIME GATES</p>
          <h2>{ar ? "ثلاثة حدود ثابتة" : "Three fixed boundaries"}</h2>
          {[
            ["publicRatings", "Public provider ratings", "التقييمات العامة"],
            [
              "automatedProviderAction",
              "Automated provider action",
              "إجراءات مقدم الرعاية الآلية",
            ],
            [
              "externalAnalyticsExport",
              "External analytics export",
              "تصدير التحليلات",
            ],
          ].map(([key, en, arabic]) => (
            <span key={key}>
              <i>×</i>
              <b>{ar ? arabic : en}</b>
              <em>{data?.runtime[key] ? "ACTIVE" : "GATED"}</em>
            </span>
          ))}
        </article>
        <article>
          <p>PRIVACY REHEARSAL</p>
          <h2>{ar ? "عشرة سيناريوهات اصطناعية" : "Ten synthetic scenarios"}</h2>
          <ul>
            <li>
              {ar
                ? "ملكية الموعد والمريض"
                : "Appointment and patient ownership"}
            </li>
            <li>
              {ar
                ? "قائمة علامات مسموحة فقط"
                : "Allowlisted structured tags only"}
            </li>
            <li>{ar ? "حجب الحجم المنخفض" : "Low-volume suppression"}</li>
            <li>
              {ar ? "سحب الرد واستبعاده" : "Withdrawal and aggregate exclusion"}
            </li>
            <li>
              {ar
                ? "صفر ردود وإجراءات وتصدير"
                : "Zero responses, actions, and exports"}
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
      <section className="experience-rehearsals">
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
            <em>0 responses · 0 actions · 0 exports</em>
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
