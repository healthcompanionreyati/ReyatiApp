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
import styles from "./partner-workspace.module.css";

type PartnerBoundary = {
  operatorName: string;
  generatedAt: string;
  workspaceEnabled: boolean;
  financialActionsEnabled: boolean;
  sources: { id: string; connected: boolean }[];
};

const sourceCopy: Record<string, { en: string; ar: string; detailEn: string; detailAr: string; mark: string }> = {
  employer_registry: { en: "Employer registry", ar: "سجل أصحاب العمل", detailEn: "No verified employer organization model is connected.", detailAr: "لا يوجد نموذج مؤسسة صاحب عمل موثّق ومتصّل.", mark: "OR" },
  employee_roster: { en: "Employee roster", ar: "قائمة الموظفين", detailEn: "No HR roster or eligibility feed is connected.", detailAr: "لا توجد قائمة موارد بشرية أو تغذية أهلية متصلة.", mark: "HR" },
  benefit_plans: { en: "Benefit plans", ar: "خطط المزايا", detailEn: "No approved plan, allowance, or rule records exist.", detailAr: "لا توجد سجلات معتمدة للخطط أو المخصصات أو القواعد.", mark: "BP" },
  funding_ledger: { en: "Funding ledger", ar: "سجل التمويل", detailEn: "No bank, payment, settlement, or funding source is connected.", detailAr: "لا يوجد مصدر مصرفي أو دفع أو تسوية أو تمويل متصل.", mark: "FL" },
  invoice_store: { en: "Invoice documents", ar: "مستندات الفواتير", detailEn: "No generated or signed invoice source is connected.", detailAr: "لا يوجد مصدر متصل لفواتير منشأة أو موقعة.", mark: "ID" },
};

const requirements = {
  en: [
    "A dedicated employer organization type with verification and an accountable owner.",
    "Email-bound invitations and separate eligibility, finance, and audit roles.",
    "A traceable employee roster with defined consent, purpose, retention, and deletion.",
    "Versioned benefit plans and eligibility rules that never use health data.",
    "An immutable funding and invoice ledger with reconciliation and dual approval.",
    "Data-separation tests proving visits, providers, and diagnoses cannot be exposed.",
  ],
  ar: [
    "نوع مؤسسة مخصص لأصحاب العمل مع تحقق ومالك مسؤول.",
    "دعوات مرتبطة بالبريد وأدوار منفصلة لإدارة الأهلية والتمويل والتدقيق.",
    "قائمة موظفين قابلة للتتبع مع موافقة وغرض واحتفاظ وحذف محددين.",
    "خطط مزايا وقواعد أهلية ذات إصدارات من دون استخدام بيانات صحية.",
    "سجل تمويل وفواتير غير قابل للتغيير مع تسوية وموافقات مزدوجة.",
    "اختبارات فصل البيانات لضمان عدم كشف الزيارات أو مقدمي الرعاية أو التشخيصات.",
  ],
};

export default function PartnerPortal() {
  const [lang] = useReyatiLocale();
  const [data, setData] = useState<PartnerBoundary | null>(null);
  const [error, setError] = useState<"forbidden" | "unavailable" | null>(null);
  const [refresh, setRefresh] = useState(0);
  const ar = lang === "ar";

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch("/api/partner/capability", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) throw new Error("forbidden");
        if (!response.ok) throw new Error("unavailable");
        const payload = await response.json().catch(() => ({})) as { data?: PartnerBoundary };
        if (!payload.data || !Array.isArray(payload.data.sources)) throw new Error("unavailable");
        return payload.data;
      })
      .then((payload) => { if (active) setData(payload); })
      .catch((reason) => {
        if (active && !(reason instanceof DOMException && reason.name === "AbortError")) {
          setError(reason.message === "forbidden" ? "forbidden" : "unavailable");
        }
      });
    return () => { active = false; controller.abort(); };
  }, [refresh]);

  const retry = () => {
    setData(null);
    setError(null);
    setRefresh((value) => value + 1);
  };

  const connected = data?.sources.filter((source) => source.connected).length ?? 0;

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"}>
    <Workspace>
      <PageHeading
        eyebrow={ar ? "مساحة الشركاء" : "PARTNER WORKSPACE"}
        title={ar ? "جاهزية تشغيل الشركاء" : "Partner operating readiness"}
        description={ar ? "عرض واضح للمصادر والصلاحيات المطلوبة قبل تفعيل أي مساحة شريك." : "A clear view of the sources and permissions required before any partner workspace becomes active."}
        actions={<><ActionLink href="/partner/onboarding">{ar ? "إعداد الشريك" : "Partner onboarding"}</ActionLink><ActionLink href="/partner/benefits">{ar ? "عمليات المزايا" : "Benefits operations"}</ActionLink><ActionLink href="/support" variant="primary">{ar ? "طلب الدعم" : "Request support"}</ActionLink></>}
      />

      {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ التحقق من الوصول" : "Checking partner access"} description={ar ? "نتحقق من المؤسسة والمصادر المصرح بها." : "Verifying the organization and its authorized sources."} />}

      {error === "forbidden" && <WorkspaceState tone="restricted" title={ar ? "تسجيل الدخول مطلوب" : "Sign-in required"} description={ar ? "لم يتم عرض أي بيانات شريك." : "No partner data was displayed."} actionHref="/auth" actionLabel={ar ? "فتح الحساب" : "Open account"} />}

      {error === "unavailable" && <WorkspaceState tone="error" title={ar ? "تعذر تحميل حالة الشريك" : "Unable to load partner status"} description={ar ? "لم يتم عرض أي بيانات أو تنفيذ أي تغيير." : "No data was displayed and no change was made."} onAction={retry} actionLabel={ar ? "حاول مرة أخرى" : "Try again"} />}

      {data && <div className={styles.stack}>
        <InlineNote>{ar ? "لا تعرض Qivaya بيانات الموظفين أو الصحة أو التمويل ما لم تكن مصادرها وصلاحياتها متصلة فعلياً." : "Qivaya does not expose employee, health, or financial data unless authoritative sources and permissions are connected."}</InlineNote>

        <Surface>
          <SectionHeading title={ar ? "مساحات تشغيل الشركاء" : "Partner operating workspaces"} description={ar ? "انتقل مباشرة إلى مساحة التشغيل المخولة لمؤسستك." : "Open the operational workspace authorized for your organization."} />
          <div className={styles.sourceGrid}>
            <ActionLink href="/partner/pharmacy">{ar ? "عمليات الصيدلية" : "Pharmacy operations"}</ActionLink>
            <ActionLink href="/partner/laboratory">{ar ? "عمليات المختبر" : "Laboratory operations"}</ActionLink>
            <ActionLink href="/partner/sample-collection">{ar ? "جمع العينات" : "Sample collection"}</ActionLink>
            <ActionLink href="/partner/home-care">{ar ? "عمليات الرعاية المنزلية" : "Home-care operations"}</ActionLink>
          </div>
        </Surface>

        <section className={styles.metrics} aria-label={ar ? "ملخص الجاهزية" : "Readiness summary"}>
          <article><span>{ar ? "المصادر المتصلة" : "Connected sources"}</span><strong>{connected} / {data.sources.length}</strong><small>{ar ? "مصادر موثوقة" : "authoritative sources"}</small></article>
          <article><span>{ar ? "مساحة التشغيل" : "Operating workspace"}</span><strong>{data.workspaceEnabled ? (ar ? "مفعّلة" : "Enabled") : (ar ? "غير مفعّلة" : "Inactive")}</strong><small>{ar ? "صلاحية من الخادم" : "server authorized"}</small></article>
          <article><span>{ar ? "الإجراءات المالية" : "Financial actions"}</span><strong>{data.financialActionsEnabled ? (ar ? "مفعّلة" : "Enabled") : (ar ? "معطّلة" : "Disabled")}</strong><small>{ar ? "حماية افتراضية" : "fail closed"}</small></article>
        </section>

        <Surface>
          <SectionHeading title={ar ? "جاهزية مصادر البيانات" : "Data-source readiness"} description={ar ? "كل قدرة أدناه تُعرض من استجابة الخادم الحالية." : "Every capability below reflects the current server response."} action={<StatusBadge tone={connected === data.sources.length ? "success" : "warning"}>{connected} / {data.sources.length} {ar ? "متصلة" : "connected"}</StatusBadge>} />
          <div className={styles.sourceGrid}>
            {data.sources.map((source) => {
              const copy = sourceCopy[source.id] ?? { en: "Unrecognized source", ar: "مصدر غير معروف", detailEn: "This source is not available in the current client.", detailAr: "هذا المصدر غير متاح في الإصدار الحالي.", mark: "—" };
              return <article className={styles.sourceCard} key={source.id}>
                <span className={styles.mark} aria-hidden="true">{copy.mark}</span>
                <div><h3>{ar ? copy.ar : copy.en}</h3><p>{ar ? copy.detailAr : copy.detailEn}</p></div>
                <StatusBadge tone={source.connected ? "success" : "warning"}>{source.connected ? (ar ? "متصل" : "Connected") : (ar ? "غير متصل" : "Not connected")}</StatusBadge>
              </article>;
            })}
          </div>
        </Surface>

        <Surface>
          <SectionHeading title={ar ? "المتطلبات قبل التفعيل" : "Requirements before activation"} description={ar ? "يجب تنفيذ هذه الضوابط والتحقق منها قبل إتاحة بيانات أو إجراءات الشركاء." : "These controls must be implemented and verified before partner data or actions are available."} />
          <ol className={styles.requirements}>{requirements[ar ? "ar" : "en"].map((item, index) => <li key={item}><span>{String(index + 1).padStart(2, "0")}</span><p>{item}</p></li>)}</ol>
        </Surface>

        <Surface className={styles.boundary}>
          <div><p>{ar ? "فصل البيانات الصحية" : "HEALTH-DATA SEPARATION"}</p><h2>{ar ? "بيانات الرعاية الفردية لا تظهر هنا" : "Individual care data never appears here"}</h2><span>{ar ? "لا يجوز للشريك رؤية المواعيد أو مقدمي الرعاية أو التشخيصات أو الملاحظات السريرية أو علاقات الرعاية الفردية." : "Partners cannot view appointments, providers, diagnoses, clinical notes, or individual care relationships."}</span></div>
          <ActionLink href="/partner/program" variant="primary">{ar ? "عرض جاهزية البرنامج" : "View programme readiness"}</ActionLink>
        </Surface>
      </div>}
    </Workspace>
  </main>;
}
