"use client";

import { useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import {
  ActionLink,
  InlineNote,
  PageHeading,
  SectionHeading,
  StatusBadge,
  Surface,
  Workspace,
  WorkspaceState,
} from "@/app/ui/Workspace";
import styles from "../partner-workspace.module.css";

type ProgrammeBoundary = {
  operatorName: string;
  workspaceEnabled: boolean;
  financialActionsEnabled: boolean;
  sources: { id: string; connected: boolean }[];
};

const foundations = [
  { id: "employer_registry", mark: "OR", en: "Verified employer", ar: "صاحب عمل موثّق", detailEn: "A programme must belong to an active, verified employer organization.", detailAr: "يجب أن ينتمي البرنامج إلى مؤسسة صاحب عمل نشطة وموثّقة." },
  { id: "benefit_plans", mark: "BP", en: "Versioned benefit plans", ar: "خطط مزايا ذات إصدارات", detailEn: "Allowances, coverage, dates, and revisions need durable approval records.", detailAr: "تحتاج المخصصات والتغطية والتواريخ والمراجعات إلى سجلات اعتماد دائمة." },
  { id: "employee_roster", mark: "HR", en: "Eligibility roster", ar: "قائمة الأهلية", detailEn: "Employment eligibility needs a traceable source, consent, and deletion rules.", detailAr: "تحتاج أهلية العمل إلى مصدر قابل للتتبع وموافقة وقواعد حذف." },
  { id: "funding_ledger", mark: "FL", en: "Funding controls", ar: "ضوابط التمويل", detailEn: "Plan publication cannot imply funds exist without an immutable ledger.", detailAr: "لا يمكن لنشر الخطة أن يعني وجود أموال من دون سجل غير قابل للتغيير." },
  { id: "invoice_store", mark: "AP", en: "Approval evidence", ar: "أدلة الاعتماد", detailEn: "Signed approvals, effective dates, and accountable owners must be recorded.", detailAr: "يجب تسجيل الاعتمادات الموقعة وتواريخ السريان والمالكين المسؤولين." },
];

const workflow = {
  en: [
    ["Versioned draft", "Explicit effective dates, benefits, and allowances."],
    ["Eligibility validation", "Employment data only; no health or individual utilization data."],
    ["Funding validation", "Recorded funds match the plan obligation."],
    ["Dual approval", "Independent programme-owner and finance approval."],
    ["Immutable publication", "Complete audit record, with a new version for every change."],
  ],
  ar: [
    ["مسودة ذات إصدار", "تواريخ سريان واضحة ومزايا ومخصصات محددة."],
    ["تحقق الأهلية", "بيانات عمل فقط؛ لا بيانات صحية أو استخدام فردي."],
    ["تحقق التمويل", "الرصيد المثبت يطابق التزامات الخطة."],
    ["موافقة مزدوجة", "اعتماد منفصل من مالك البرنامج ومسؤول التمويل."],
    ["نشر غير قابل للتغيير", "سجل تدقيق كامل مع نسخة جديدة لأي تعديل."],
  ],
};

export default function PartnerProgramme() {
  const [lang] = useReyatiLocale();
  const [data, setData] = useState<ProgrammeBoundary | null>(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const ar = lang === "ar";

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch("/api/partner/capability?surface=programme", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("unavailable");
        const payload = await response.json().catch(() => ({})) as { data?: ProgrammeBoundary };
        if (!payload.data || !Array.isArray(payload.data.sources)) throw new Error("unavailable");
        return payload.data;
      })
      .then((payload) => { if (active) setData(payload); })
      .catch((reason) => {
        if (active && !(reason instanceof DOMException && reason.name === "AbortError")) setError(true);
      });
    return () => { active = false; controller.abort(); };
  }, [refresh]);

  const retry = () => {
    setData(null);
    setError(false);
    setRefresh((value) => value + 1);
  };

  const connected = data?.sources.filter((source) => source.connected).length ?? 0;

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"}>
    <Workspace>
      <PageHeading
        eyebrow={ar ? "تصميم البرنامج وضوابطه" : "PROGRAMME DESIGN & CONTROL"}
        title={ar ? "جاهزية برنامج المزايا" : "Benefits programme readiness"}
        description={ar ? "خطوات واضحة وقابلة للتدقيق تسبق إنشاء أي خطة حقيقية أو نشرها." : "Clear, auditable foundations that must exist before a real benefit programme can be created or published."}
        actions={<><ActionLink href="/partner">{ar ? "حالة مساحة الشركاء" : "Partner status"}</ActionLink><ActionLink href="/partner/benefits" variant="primary">{ar ? "مساحة المزايا" : "Benefits workspace"}</ActionLink></>}
      />

      {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ التحقق من القدرة" : "Checking programme capability"} description={ar ? "نتحقق من المصادر وسجل الموافقات." : "Verifying sources and approval records."} />}

      {error && <WorkspaceState tone="error" title={ar ? "تعذر تحميل حالة البرنامج" : "Unable to load programme status"} description={ar ? "لم يتم عرض أو تعديل أي برنامج." : "No programme was displayed or changed."} onAction={retry} actionLabel={ar ? "حاول مرة أخرى" : "Try again"} />}

      {data && <div className={styles.stack}>
        <InlineNote>{ar ? "المواعيد ومقدمو الرعاية والتشخيصات والمطالبات لا تدخل أبداً في أهلية العمل أو قرارات المزايا." : "Appointments, providers, diagnoses, and claims never enter employment eligibility or benefit decisions."}</InlineNote>

        <section className={styles.metrics} aria-label={ar ? "ملخص البرنامج" : "Programme summary"}>
          <article><span>{ar ? "أسس جاهزة" : "Ready foundations"}</span><strong>{connected} / {foundations.length}</strong><small>{ar ? "ضوابط موثوقة" : "verified controls"}</small></article>
          <article><span>{ar ? "محرر البرنامج" : "Programme editor"}</span><strong>{data.workspaceEnabled ? (ar ? "مفعّل" : "Enabled") : (ar ? "مغلق" : "Closed")}</strong><small>{ar ? "من الخادم" : "server controlled"}</small></article>
          <article><span>{ar ? "حركة الأموال" : "Money movement"}</span><strong>{data.financialActionsEnabled ? (ar ? "مفعّلة" : "Enabled") : (ar ? "معطّلة" : "Disabled")}</strong><small>{ar ? "حدود مالية" : "financial boundary"}</small></article>
        </section>

        <Surface>
          <SectionHeading title={ar ? "أسس التفعيل" : "Activation foundations"} description={ar ? "يجب اتصال كل أساس والتحقق منه قبل فتح محرر البرنامج." : "Every foundation must be connected and verified before the programme editor can open."} action={<StatusBadge tone={connected === foundations.length ? "success" : "warning"}>{connected} / {foundations.length} {ar ? "جاهزة" : "ready"}</StatusBadge>} />
          <div className={styles.sourceGrid}>
            {foundations.map((foundation) => {
              const ready = data.sources.some((source) => source.id === foundation.id && source.connected);
              return <article className={styles.sourceCard} key={foundation.id}>
                <span className={styles.mark} aria-hidden="true">{foundation.mark}</span>
                <div><h3>{ar ? foundation.ar : foundation.en}</h3><p>{ar ? foundation.detailAr : foundation.detailEn}</p></div>
                <StatusBadge tone={ready ? "success" : "warning"}>{ready ? (ar ? "جاهز" : "Ready") : (ar ? "غير جاهز" : "Not ready")}</StatusBadge>
              </article>;
            })}
          </div>
        </Surface>

        <Surface>
          <SectionHeading title={ar ? "سير عمل النشر المطلوب" : "Required publication workflow"} description={ar ? "لن تُنشر خطة مستقبلية إلا بعد إكمال هذه المراحل على الخادم." : "A future plan must not publish until these server-enforced stages complete."} />
          <ol className={styles.workflow}>{workflow[ar ? "ar" : "en"].map(([title, detail], index) => <li key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{detail}</p></div></li>)}</ol>
        </Surface>

        <Surface className={styles.boundary}>
          <div><p>{ar ? "حدود قرار الأهلية" : "ELIGIBILITY DECISION BOUNDARY"}</p><h2>{ar ? "البيانات الصحية محظورة" : "Health data is prohibited"}</h2><span>{ar ? "لا يجوز استخدام التشخيص أو الزيارة أو مقدم الرعاية أو الدواء أو المطالبة لتحديد الأهلية أو اتخاذ قرار توظيف." : "Diagnoses, visits, providers, medications, and claims cannot determine eligibility or employment decisions."}</span></div>
          <ActionLink href="/support" variant="primary">{ar ? "مناقشة التفعيل" : "Discuss activation"}</ActionLink>
        </Surface>
      </div>}
    </Workspace>
  </main>;
}
