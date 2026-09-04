"use client";

import { useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon, { navigationIcon, type IconName } from "@/app/ui/Icon";
import { Action, ActionLink, EmptyState, PageHeading, SectionHeading, Surface, Workspace } from "@/app/ui/Workspace";
import styles from "@/app/ui/operations.module.css";

type Overview = {
  operatorName: string;
  generatedAt: string;
  metrics: {
    pendingProviderReviews: number; pendingOrganizationReviews: number; openSupportCases: number; criticalSupportCases: number;
    activeOrganizations: number; verifiedProviders: number; activePlatformRoles: number; pendingPlatformInvitations: number;
  };
  recentActivity: { action: string; resourceType: string; outcome: string; createdAt: string }[];
};

function words(value: string) { return value.replaceAll(".", " · ").replaceAll("_", " "); }
async function requestOverview() {
  const response = await fetch("/api/admin/overview", { credentials: "same-origin" });
  if (response.status === 401) throw new Error("auth");
  if (response.status === 403) throw new Error("forbidden");
  if (!response.ok) throw new Error("unavailable");
  const payload = await response.json().catch(() => ({})) as { data?: Overview };
  if (!payload.data) throw new Error("unavailable");
  return payload.data;
}

export default function Admin() {
  const [lang] = useReyatiLocale();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"auth" | "forbidden" | "unavailable" | null>(null);
  const ar = lang === "ar";

  useEffect(() => {
    let active = true;
    requestOverview().then((data) => { if (active) setOverview(data); })
      .catch((reason: Error) => { if (active) setError(reason.message === "auth" || reason.message === "forbidden" ? reason.message : "unavailable"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function refresh() {
    setLoading(true); setError(null);
    try { setOverview(await requestOverview()); }
    catch (reason) { setError(reason instanceof Error && (reason.message === "auth" || reason.message === "forbidden") ? reason.message : "unavailable"); }
    finally { setLoading(false); }
  }

  const queueCards: { value: number; label: string; detail: string; href: string; icon: IconName }[] = overview ? [
    { value: overview.metrics.pendingProviderReviews, label: ar ? "مراجعات مقدمي الرعاية" : "Provider reviews", detail: ar ? "طلبات تحقق معلّقة" : "Pending verification applications", href: "/admin/verification", icon: "check" },
    { value: overview.metrics.pendingOrganizationReviews, label: ar ? "مراجعات المؤسسات" : "Organization reviews", detail: ar ? "مؤسسات تنتظر القرار" : "Organizations awaiting a decision", href: "/admin/organizations", icon: "building" },
    { value: overview.metrics.openSupportCases, label: ar ? "حالات الدعم المفتوحة" : "Open support cases", detail: overview.metrics.criticalSupportCases ? `${overview.metrics.criticalSupportCases} ${ar ? "حرجة" : "critical"}` : (ar ? "لا توجد حالات حرجة" : "No critical cases"), href: "/admin/cases", icon: "help" },
    { value: overview.metrics.pendingPlatformInvitations, label: ar ? "دعوات المنصة" : "Platform invitations", detail: ar ? "دعوات صالحة معلّقة" : "Valid invitations awaiting acceptance", href: "/admin/access", icon: "users" },
  ] : [];
  const quickLaunch = [
    { href: "/admin/verification", en: "Review providers", ar: "راجع مقدمي الرعاية", detailEn: "Clear verified onboarding backlog", detailAr: "صفِّ طابور التحقق" },
    { href: "/admin/cases", en: "Open support", ar: "افتح الدعم", detailEn: "Work on active priority cases", detailAr: "تعامل مع الحالات النشطة" },
    { href: "/admin/audit", en: "Audit ledger", ar: "سجل التدقيق", detailEn: "Inspect protected activity", detailAr: "راجع النشاط المحمي" },
    { href: "/admin/operations", en: "System health", ar: "صحة النظام", detailEn: "Check operational posture", detailAr: "تحقق من الوضع التشغيلي" },
    { href: "/admin/incidents", en: "Incidents", ar: "الحوادث", detailEn: "See active safety events", detailAr: "راجع الأحداث النشطة" },
    { href: "/admin/pilot-review", en: "Pilot review", ar: "مراجعة الإطلاق", detailEn: "Review readiness and cohort status", detailAr: "راجع الجاهزية والحالة" },
  ];
  const dateFormat = new Intl.DateTimeFormat(ar ? "ar-QA" : "en-QA", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Qatar" });

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"} id="main-content" data-ui-workspace="admin">
    <Workspace><div className={styles.stack}>
      <PageHeading eyebrow={ar ? "مركز التحكم في المنصة" : "Platform control centre"} title={ar ? "نظرة عامة على العمليات" : "Operations overview"} description={ar ? "إجماليات حقيقية ومسارات مباشرة إلى مساحات العمل المصرّح بها." : "Live totals and direct routes into authorized operational workspaces."} actions={<Action icon="refresh" disabled={loading} onClick={() => void refresh()}>{ar ? "تحديث" : "Refresh"}</Action>} />
      <div className={styles.note}><span className={styles.noteIcon}><Icon name="shield"/></span><p><b>{ar ? "لا توجد قرارات إدارية في هذه الصفحة" : "This overview does not perform administrative decisions"}</b>{ar ? "استخدم مساحة العمل المخصصة لكل مهمة. كل قراءة وتغيير مهم يُسجل في سجل التدقيق." : "Use the dedicated workspace for each task. Material reads and changes are recorded in the audit ledger."}</p></div>

      {overview && <section className={styles.linkGrid} aria-label={ar ? "روابط سريعة" : "Quick launch"}>{quickLaunch.map((item) => <a className={styles.linkCard} key={item.href} href={item.href}><span className={styles.linkIcon}><Icon name={navigationIcon(item.href)}/></span><div><b>{ar ? item.ar : item.en}</b><small>{ar ? item.detailAr : item.detailEn}</small></div><Icon className={styles.linkArrow} name="arrow"/></a>)}</section>}

      {loading && !overview ? <Surface><div className={styles.emptyWrap}><EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل العمليات المحمية" : "Loading protected operations"} description={ar ? "يتم التحقق من دور مسؤول المنصة." : "Verifying the platform administrator role."}/></div></Surface>
        : error ? <Surface><div className={styles.emptyWrap}><EmptyState icon="shield" title={error === "auth" ? (ar ? "يلزم تسجيل الدخول" : "Sign in required") : error === "forbidden" ? (ar ? "دور مسؤول المنصة مطلوب" : "Platform administrator access required") : (ar ? "تعذر تحميل النظرة العامة" : "Overview could not be loaded")} description={error === "forbidden" ? (ar ? "يجب تعيين دور مسؤول منصة نشط لهذا الحساب." : "This account must have an active platform administrator role.") : (ar ? "أعد المحاولة أو افتح الدعم." : "Try again or open support if the problem continues.")}><ActionLink variant="primary" href={error === "auth" ? "/auth" : error === "forbidden" ? "/admin/access" : "/support"}>{error === "auth" ? (ar ? "تسجيل الدخول" : "Sign in") : error === "forbidden" ? (ar ? "مراجعة الوصول" : "Review access") : (ar ? "فتح الدعم" : "Open support")}</ActionLink></EmptyState></div></Surface>
        : overview && <>
          <section className={styles.statGrid} aria-label={ar ? "قوائم العمل" : "Operational queues"}>{queueCards.map((card) => <a className={styles.statCard} href={card.href} key={card.href}><span className={styles.statIcon}><Icon name={card.icon}/></span><div><b>{card.value}</b><p>{card.label}</p><small>{card.detail}</small></div></a>)}</section>
          <section className={styles.twoColumn}>
            <Surface><SectionHeading title={ar ? "حالة المنصة المسجلة" : "Recorded platform state"} description={ar ? "إجماليات مباشرة من سجلات كيفايا" : "Direct totals from Qivaya records"}/><div className={styles.panelBody}><div className={styles.stateGrid}><a className={styles.stateLink} href="/admin/organizations"><b>{overview.metrics.activeOrganizations}</b><span>{ar ? "مؤسسات نشطة" : "Active organizations"}</span></a><a className={styles.stateLink} href="/admin/verification"><b>{overview.metrics.verifiedProviders}</b><span>{ar ? "مقدمو رعاية موثّقون" : "Verified providers"}</span></a><a className={styles.stateLink} href="/admin/access"><b>{overview.metrics.activePlatformRoles}</b><span>{ar ? "أدوار منصة نشطة" : "Active platform roles"}</span></a></div></div></Surface>
            <Surface><SectionHeading title={ar ? "النشاط الأخير" : "Recent recorded activity"} description={ar ? "من دون بيانات شخصية أو حمولة التدقيق" : "No personal data or audit payloads"} action={<ActionLink variant="quiet" href="/admin/audit">{ar ? "فتح السجل" : "Open ledger"}</ActionLink>}/>{overview.recentActivity.length ? <div className={styles.activityList}>{overview.recentActivity.map((event, index) => <div className={styles.activityItem} key={`${event.createdAt}:${event.action}:${index}`}><span className={`${styles.activityDot} ${event.outcome === "success" ? "" : styles.activityDotWarning}`}/><div><b>{words(event.action)}</b><small>{words(event.resourceType)}</small></div><time>{dateFormat.format(new Date(event.createdAt))}</time></div>)}</div> : <div className={styles.emptyWrap}><EmptyState icon="check" title={ar ? "لا توجد أحداث مسجلة" : "No recorded activity"}/></div>}</Surface>
          </section>
          <section className={styles.coverageGrid}>
            <article className={styles.coverageCard}><span className={styles.linkIcon}><Icon name="chart"/></span><h2>{ar ? "الضوابط المالية" : "Finance controls"}</h2><p>{ar ? "تستخدم حالات دعم المدفوعات مراجعة مزدوجة وسجلاً غير قابل للاستبدال، من دون تنفيذ حركة مالية." : "Payment-support cases use dual review and append-only adjustment records without executing money movement."}</p><a href="/admin/finance-controls">{ar ? "فتح الضوابط المالية" : "Open finance controls"} →</a></article>
            <article className={styles.coverageCard}><span className={styles.linkIcon}><Icon name="check"/></span><h2>{ar ? "إشراف المراجعات" : "Review moderation"}</h2><p>{ar ? "مراجعات مرتبطة بمواعيد مكتملة مع قرارات بشرية واستئناف وإجماليات تحمي الخصوصية." : "Completed-appointment reviews with human decisions, appeals, and privacy-thresholded aggregates."}</p><a href="/admin/reviews">{ar ? "فتح طابور المراجعات" : "Open review queue"} →</a></article>
          </section>
          <footer className={styles.foot}><p>{ar ? "تم إنشاء هذه الإجماليات من بيانات المنصة المسجلة فقط." : "These totals are generated only from recorded platform data."}</p><time>{dateFormat.format(new Date(overview.generatedAt))}</time></footer>
        </>}
    </div></Workspace>
  </main>;
}
