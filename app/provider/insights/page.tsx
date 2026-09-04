"use client";

import { useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import {
  Action,
  ActionLink,
  InlineNote,
  PageHeading,
  ProgressMeter,
  SectionHeading,
  Surface,
  Workspace,
  WorkspaceState,
} from "@/app/ui/Workspace";
import styles from "../provider-analytics.module.css";

type Range = 7 | 30 | 90;
type Breakdown = { label: string; count: number | null; suppressed: boolean };
type Insights = {
  providerName: string;
  organizationName: string;
  range: { days: Range; start: string; end: string };
  generatedAt: string;
  privacyThreshold: number;
  metrics: {
    scheduled: number;
    completed: number;
    upcoming: number;
    cancelled: number;
    completionRate: number;
    cancellationRate: number;
    scheduledChange: number | null;
  };
  daily: { date: string; count: number }[];
  statusBreakdown: Breakdown[];
  modeBreakdown: Breakdown[];
};

type LoadError = "auth" | "forbidden" | "unavailable";

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function BreakdownList({ items, threshold, ar }: { items: Breakdown[]; threshold: number; ar: boolean }) {
  if (items.length === 0) return <div className={styles.threshold}><p>{ar ? "لا توجد بيانات مسجلة في هذه الفترة." : "No data was recorded in this period."}</p></div>;
  return <div className={styles.breakdown}>{items.map((item) => <div className={styles.breakdownRow} key={item.label}>
    <span>{label(item.label)}</span>
    <strong>{item.suppressed ? `<${threshold}` : item.count}</strong>
  </div>)}</div>;
}

export default function ProviderInsights() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [range, setRange] = useState<Range>(30);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/provider/insights?days=${range}`, { credentials: "same-origin", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) throw new Error("auth");
        if (response.status === 403) throw new Error("forbidden");
        if (!response.ok) throw new Error("unavailable");
        const data = await response.json().catch(() => null) as Insights | null;
        if (!data || !Array.isArray(data.daily)) throw new Error("unavailable");
        return data;
      })
      .then(setInsights)
      .catch((cause: Error) => {
        if (cause.name === "AbortError") return;
        setError(cause.message === "auth" || cause.message === "forbidden" ? cause.message : "unavailable");
      });
    return () => controller.abort();
  }, [range, refresh]);

  const chartMax = useMemo(() => Math.max(1, ...(insights?.daily.map((day) => day.count) ?? [1])), [insights]);

  function changeRange(value: Range) {
    if (value === range) return;
    setInsights(null);
    setError(null);
    setRange(value);
  }

  function retry() {
    setInsights(null);
    setError(null);
    setRefresh((value) => value + 1);
  }

  function exportAggregate() {
    if (!insights) return;
    const rows = [
      ["Qivaya provider appointment aggregate"],
      ["Range start", insights.range.start],
      ["Range end", insights.range.end],
      ["Scheduled", insights.metrics.scheduled],
      ["Completed", insights.metrics.completed],
      ["Upcoming", insights.metrics.upcoming],
      ["Cancelled or declined", insights.metrics.cancelled],
      [],
      ["Date", "Scheduled appointments"],
      ...insights.daily.map((day) => [day.date, day.count]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `qivaya-provider-insights-${insights.range.days}-days.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace>
      <PageHeading
        eyebrow={ar ? "رؤية تشغيلية" : "OPERATIONAL VIEW"}
        title={ar ? "التقارير والتحليلات" : "Insights & analytics"}
        description={ar ? "اتجاهات من مواعيدك فقط، مع إخفاء التفاصيل الصغيرة لحماية الخصوصية." : "Trends from your appointments only, with smaller details suppressed to protect privacy."}
        actions={<><ActionLink href="/provider">{ar ? "مساحة مقدم الرعاية" : "Provider workspace"}</ActionLink><Action variant="primary" onClick={exportAggregate} disabled={!insights}>{ar ? "تصدير CSV" : "Export CSV"}</Action></>}
      />

      <InlineNote>{ar ? `لا تظهر هوية المريض أو حالته السريرية. تُخفى الشرائح التي تقل عن ${insights?.privacyThreshold ?? 10} مواعيد.` : `No patient identity or clinical context is included. Segments below ${insights?.privacyThreshold ?? 10} appointments are suppressed.`}</InlineNote>

      <div className={styles.toolbar}>
        <div className={styles.range} aria-label={ar ? "فترة التقرير" : "Report range"}>{([7, 30, 90] as Range[]).map((value) => <button type="button" key={value} aria-pressed={range === value} onClick={() => changeRange(value)}>{value} {ar ? "يوم" : "days"}</button>)}</div>
        <small>{insights ? `${ar ? "أُنشئ" : "Generated"} ${new Intl.DateTimeFormat(ar ? "ar-QA" : "en-QA", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Qatar" }).format(new Date(insights.generatedAt))}` : (ar ? "جارٍ التحقق من النطاق" : "Verifying scope")}</small>
      </div>

      {error && <WorkspaceState
        tone={error === "forbidden" ? "restricted" : "error"}
        title={error === "auth" ? (ar ? "يلزم تسجيل الدخول" : "Sign in required") : error === "forbidden" ? (ar ? "دور مقدم رعاية موثّق مطلوب" : "Verified provider access required") : (ar ? "تعذر تحميل الرؤى" : "Insights could not be loaded")}
        description={ar ? "لم تُعرض أي بيانات تحليلية." : "No analytics data was displayed."}
        actionHref={error === "auth" ? "/auth" : error === "forbidden" ? "/provider/settings" : undefined}
        onAction={error === "unavailable" ? retry : undefined}
        actionLabel={error === "auth" ? (ar ? "تسجيل الدخول" : "Sign in") : error === "forbidden" ? (ar ? "مراجعة الإعداد" : "Review setup") : (ar ? "إعادة المحاولة" : "Try again")}
      />}
      {!insights && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ إعداد الإجماليات" : "Preparing appointment aggregates"} description={ar ? "يتم احتساب الفترة المطلوبة ضمن نطاق مقدم الرعاية المصرّح به." : "Calculating the selected period within your authorized provider scope."} />}

      {insights && <div className={styles.stack}>
        <section className={styles.metaGrid} aria-label={ar ? "نطاق التقرير" : "Report scope"}>
          <article><small>{ar ? "الحساب" : "Account"}</small><strong>{insights.providerName}</strong></article>
          <article><small>{ar ? "المؤسسة" : "Organization"}</small><strong>{insights.organizationName}</strong></article>
          <article><small>{ar ? "الفترة" : "Range"}</small><strong>{insights.range.days} {ar ? "يوم" : "days"}</strong></article>
          <article><small>{ar ? "حد الخصوصية" : "Privacy threshold"}</small><strong>{insights.privacyThreshold}+</strong></article>
        </section>

        <section className={styles.metricGrid} aria-label={ar ? "إجماليات المواعيد" : "Appointment totals"}>
          <article><strong>{insights.metrics.scheduled}</strong><span>{ar ? "مواعيد مجدولة" : "Scheduled"}</span><i>{insights.metrics.scheduledChange === null ? (ar ? "لا توجد فترة سابقة" : "No prior baseline") : `${insights.metrics.scheduledChange >= 0 ? "+" : ""}${insights.metrics.scheduledChange}%`}</i></article>
          <article><strong>{insights.metrics.completed}</strong><span>{ar ? "مكتملة" : "Completed"}</span><small>{insights.metrics.completionRate}% {ar ? "من المجدول" : "of scheduled"}</small></article>
          <article><strong>{insights.metrics.upcoming}</strong><span>{ar ? "قادمة أو معلّقة" : "Upcoming or pending"}</span><small>{ar ? "مؤكدة أو بانتظار التأكيد" : "Confirmed or awaiting confirmation"}</small></article>
          <article><strong>{insights.metrics.cancelled}</strong><span>{ar ? "ملغاة أو مرفوضة" : "Cancelled or declined"}</span><small>{insights.metrics.cancellationRate}% {ar ? "من المجدول" : "of scheduled"}</small></article>
        </section>

        {insights.metrics.scheduled === 0 ? <WorkspaceState tone="empty" title={ar ? "لا توجد مواعيد في هذه الفترة" : "No appointments in this period"} description={ar ? "اختر فترة أطول أو راجع خدماتك المنشورة وتوفّرك." : "Choose a longer period, or review your published services and availability."} actionHref="/provider/services" actionLabel={ar ? "إدارة الخدمات" : "Manage services"} /> : <section className={styles.analyticsGrid}>
          <Surface>
            <SectionHeading title={ar ? "اتجاه المواعيد المجدولة" : "Scheduled appointment trend"} description={ar ? "حسب تاريخ الموعد في توقيت قطر" : "By appointment date in Qatar time"} />
            <div className={styles.chartBody} aria-label={ar ? "مخطط المواعيد اليومية" : "Daily appointment chart"}>{insights.daily.map((day, index) => <div className={styles.chartColumn} key={day.date} title={`${day.date}: ${day.count}`}>
              <span>{day.count || ""}</span>
              <ProgressMeter orientation="vertical" className={styles.chartBar} value={day.count} max={chartMax} label={`${day.date}: ${day.count}`} />
              {(insights.daily.length <= 30 || index % Math.ceil(insights.daily.length / 12) === 0) ? <small>{new Intl.DateTimeFormat(ar ? "ar-QA" : "en-QA", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${day.date}T00:00:00Z`))}</small> : <span aria-hidden="true" />}
            </div>)}</div>
          </Surface>
          <Surface><SectionHeading title={ar ? "تفصيل الحالة" : "Status breakdown"} description={ar ? "تُخفى أي شريحة صغيرة" : "Small segments are suppressed"} /><BreakdownList items={insights.statusBreakdown} threshold={insights.privacyThreshold} ar={ar} /></Surface>
          <Surface><SectionHeading title={ar ? "أنماط الرعاية" : "Care modes"} description={ar ? "من بيانات المواعيد المسجلة" : "From recorded appointment modes"} /><BreakdownList items={insights.modeBreakdown} threshold={insights.privacyThreshold} ar={ar} /></Surface>
          <Surface className={styles.boundary}><h2>{ar ? "ما لا تقيسه هذه الصفحة" : "What this page does not measure"}</h2><p>{ar ? "لا تتوفر حالياً بيانات مصدر الاكتشاف أو وقت الانتظار أو استغلال السعة. لن تستنتج Qivaya هذه القيم من المواعيد." : "Discovery source, wait time, and capacity utilization are not currently recorded. Qivaya will not infer them from appointment data."}</p></Surface>
        </section>}
      </div>}
    </Workspace>
  </main>;
}
