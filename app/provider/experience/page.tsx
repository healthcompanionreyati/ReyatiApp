"use client";

import { useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import {
  ActionLink,
  InlineNote,
  PageHeading,
  ProgressMeter,
  SectionHeading,
  StatusBadge,
  Surface,
  Workspace,
  WorkspaceState,
} from "@/app/ui/Workspace";
import styles from "../provider-analytics.module.css";

type Insight = {
  thresholdMet: boolean;
  responseCount: number | null;
  minimumResponses: number;
  averages: Record<string, number> | null;
  topTags: Array<{ tag: string; count: number }>;
};

type ExperienceData = {
  privacyThreshold: number;
  preVisit: Insight;
  postVisit: Insight;
  boundary: string;
  contentVisibility: string;
  runtime: Record<string, boolean>;
};

type LoadError = "auth" | "forbidden" | "unavailable";

function words(key: string) {
  return key.replace("Rating", "").replaceAll(/([A-Z])/g, " $1").trim();
}

function InsightCard({ title, item, ar }: { title: string; item: Insight; ar: boolean }) {
  const responseLabel = item.thresholdMet
    ? `${item.responseCount ?? 0} ${ar ? "ردود" : "responses"}`
    : `< ${item.minimumResponses}`;

  return <Surface>
    <SectionHeading title={title} action={<StatusBadge tone={item.thresholdMet ? "success" : "warning"}>{responseLabel}</StatusBadge>} />
    {item.thresholdMet && item.averages ? <div className={styles.insightBody}>
      {Object.entries(item.averages).map(([key, value]) => <div className={styles.scoreRow} key={key}>
        <strong>{value.toFixed(1)}</strong>
        <span>{words(key)}</span>
        <ProgressMeter value={value} max={5} label={`${words(key)} ${value.toFixed(1)} of 5`} />
      </div>)}
      {item.topTags.length > 0 && <div className={styles.tags}>{item.topTags.map((tag) => <span key={tag.tag}>{tag.tag.replaceAll("_", " ")} · {tag.count}</span>)}</div>}
    </div> : <div className={styles.threshold}>
      <h3>{ar ? "الحد الأدنى للخصوصية لم يتحقق" : "Privacy threshold not reached"}</h3>
      <p>{ar ? `تظهر النتائج بعد ${item.minimumResponses} ردود نشطة على الأقل. لا يظهر العدد الدقيق قبل ذلك.` : `Insights appear after at least ${item.minimumResponses} active responses. The exact low-volume count stays hidden.`}</p>
    </div>}
  </Surface>;
}

export default function ProviderExperience() {
  const { lang } = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<ExperienceData | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/provider/experience", { cache: "no-store", credentials: "same-origin", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) throw new Error("auth");
        if (response.status === 403) throw new Error("forbidden");
        const payload = await response.json().catch(() => ({})) as { data?: ExperienceData; error?: string };
        if (!response.ok || !payload.data) throw new Error("unavailable");
        return payload.data;
      })
      .then(setData)
      .catch((cause: Error) => {
        if (cause.name === "AbortError") return;
        setError(cause.message === "auth" || cause.message === "forbidden" ? cause.message : "unavailable");
      });
    return () => controller.abort();
  }, [refresh]);

  const retry = () => {
    setData(null);
    setError(null);
    setRefresh((value) => value + 1);
  };

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace>
      <PageHeading
        eyebrow={ar ? "رؤى مقدم الرعاية" : "PROVIDER INSIGHTS"}
        title={ar ? "أنماط مفيدة وخصوصية محمية" : "Useful patterns. Protected privacy."}
        description={ar ? "افهم تجربة الحجز والزيارة من نتائج منظمة ومجمعة فقط." : "Understand booking and visit experience through structured, aggregated results only."}
        actions={<><ActionLink href="/provider">{ar ? "مساحة مقدم الرعاية" : "Provider workspace"}</ActionLink><ActionLink href="/provider/insights" variant="primary">{ar ? "تحليلات المواعيد" : "Appointment analytics"}</ActionLink></>}
      />

      <InlineNote>{ar ? "لا تعرض هذه المساحة أسماء المرضى أو المواعيد أو الردود الفردية أو أعداداً أقل من حد الخصوصية." : "This workspace exposes no patient names, appointment references, individual responses, or counts below the privacy threshold."}</InlineNote>

      {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ إعداد رؤى التجربة" : "Preparing experience insights"} description={ar ? "يتم تطبيق حد الخصوصية قبل عرض أي نتيجة." : "The privacy threshold is applied before any result is displayed."} />}
      {error && <WorkspaceState
        tone={error === "forbidden" ? "restricted" : "error"}
        title={error === "auth" ? (ar ? "يلزم تسجيل الدخول" : "Sign in required") : error === "forbidden" ? (ar ? "وصول مقدم الرعاية مطلوب" : "Provider access required") : (ar ? "تعذر تحميل الرؤى" : "Insights could not be loaded")}
        description={ar ? "لم تُعرض أي بيانات تجربة." : "No experience data was displayed."}
        actionHref={error === "auth" ? "/auth" : error === "forbidden" ? "/provider/settings" : undefined}
        onAction={error === "unavailable" ? retry : undefined}
        actionLabel={error === "auth" ? (ar ? "تسجيل الدخول" : "Sign in") : error === "forbidden" ? (ar ? "مراجعة الإعداد" : "Review setup") : (ar ? "إعادة المحاولة" : "Try again")}
      />}

      {data && <div className={styles.stack}>
        <section className={styles.metaGrid} aria-label={ar ? "حدود الرؤى" : "Insight boundaries"}>
          <article><small>{ar ? "حد الخصوصية" : "Privacy threshold"}</small><strong>{data.privacyThreshold}+ {ar ? "ردود" : "responses"}</strong></article>
          <article><small>{ar ? "قبل الزيارة" : "Pre-visit"}</small><strong>{data.preVisit.thresholdMet ? (ar ? "متاح" : "Available") : (ar ? "محجوب" : "Suppressed")}</strong></article>
          <article><small>{ar ? "بعد الزيارة" : "Post-visit"}</small><strong>{data.postVisit.thresholdMet ? (ar ? "متاح" : "Available") : (ar ? "محجوب" : "Suppressed")}</strong></article>
          <article><small>{ar ? "نطاق المحتوى" : "Content visibility"}</small><strong>{data.contentVisibility.replaceAll("_", " ")}</strong></article>
        </section>

        <section className={styles.insightGrid}>
          <InsightCard title={ar ? "تجربة ما قبل الزيارة" : "Pre-visit experience"} item={data.preVisit} ar={ar} />
          <InsightCard title={ar ? "تجربة ما بعد الزيارة" : "Post-visit experience"} item={data.postVisit} ar={ar} />
        </section>

        <Surface>
          <SectionHeading title={ar ? "ضوابط الرؤية" : "Visibility guardrails"} description={data.boundary} />
          <div className={styles.guardrails}>
            <article><span>01</span><h3>{ar ? "لا توجد ردود فردية" : "No individual responses"}</h3><p>{ar ? "لا تظهر هوية المريض أو مرجع الموعد." : "Patient identity and appointment references are never exposed."}</p></article>
            <article><span>02</span><h3>{ar ? "لا يوجد تصنيف عام" : "No public rating"}</h3><p>{ar ? "لا تنشر النتائج في ملف مقدم الرعاية." : "Insights are not published to the provider profile."}</p></article>
            <article><span>03</span><h3>{ar ? "لا إجراء آلي" : "No automated action"}</h3><p>{ar ? "لا تؤدي النتيجة إلى ترتيب أو عقوبة أو قرار آلي." : "Scores never trigger ranking, discipline, or automated decisions."}</p></article>
          </div>
        </Surface>
      </div>}
    </Workspace>
  </main>;
}
