"use client";

import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useEffect, useState } from "react";
import { Action, ProgressMeter, WorkspaceState } from "@/app/ui/Workspace";

type StatusRow = {
  status: string;
  entryCount: number;
  recordedAmountQar: number;
  refundAmountQar: number;
  latestUpdate: string | null;
};

type FinanceData = {
  operatorName: string;
  generatedAt: string;
  metrics: {
    totalEntries: number;
    recordedAmountQar: number;
    paidAmountQar: number;
    recordedRefundAmountQar: number;
    pendingRefundEntries: number;
    providerReferencedEntries: number;
    processorEventsReceived: number;
    processorEventsFailed: number;
  };
  statuses: StatusRow[];
  paymentProvider: { provider: "stripe"; enabled: boolean; mode: "test" | "live" | null; checkoutReady: boolean; webhookReady: boolean; reason: string | null };
  processorEvents: { status: string; count: number }[];
};

const explanations: Record<string, [string, string]> = {
  not_charged: ["Created at booking; no charge is claimed", "تم إنشاؤه عند الحجز؛ لا توجد مطالبة بتحصيل"],
  authorized: ["An authorization status was recorded", "تم تسجيل حالة تفويض"],
  paid: ["A paid status was recorded", "تم تسجيل حالة مدفوعة"],
  refund_pending: ["A pending refund status was recorded", "تم تسجيل حالة استرداد معلّق"],
  refunded: ["A refunded status was recorded", "تم تسجيل حالة مستردة"],
  failed: ["A failed payment status was recorded", "تم تسجيل حالة دفع فاشلة"],
};

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function qar(value: number, ar: boolean) {
  return new Intl.NumberFormat(ar ? "ar-QA" : "en-QA", { style: "currency", currency: "QAR", maximumFractionDigits: 0 }).format(value);
}

async function requestFinance() {
  const response = await fetch("/api/admin/finance", { credentials: "same-origin" });
  if (response.status === 401) throw new Error("auth");
  if (response.status === 403) throw new Error("forbidden");
  if (!response.ok) throw new Error("unavailable");
  const payload = await response.json().catch(() => ({})) as { data?: FinanceData };
  if (!payload.data) throw new Error("unavailable");
  return payload.data;
}

export default function FinanceOperations() {
  const [lang] = useReyatiLocale();
  const [data, setData] = useState<FinanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"auth" | "forbidden" | "unavailable" | null>(null);
  const ar = lang === "ar";

  useEffect(() => {
    let active = true;
    requestFinance().then((next) => { if (active) setData(next); })
      .catch((reason: Error) => { if (active) setError(reason.message === "auth" || reason.message === "forbidden" ? reason.message : "unavailable"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function refresh() {
    setLoading(true); setError(null);
    try { setData(await requestFinance()); }
    catch (reason) { setError(reason instanceof Error && (reason.message === "auth" || reason.message === "forbidden") ? reason.message : "unavailable"); }
    finally { setLoading(false); }
  }

  function exportAggregate() {
    if (!data) return;
    const rows = [
      ["Qivaya payment ledger aggregate"],
      ["Generated", data.generatedAt],
      [],
      ["Status", "Entry count", "Recorded amount QAR", "Recorded refund QAR", "Latest update"],
      ...data.statuses.map((row) => [row.status, row.entryCount, row.recordedAmountQar, row.refundAmountQar, row.latestUpdate ?? ""]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "qivaya-payment-ledger-aggregate.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  const largestCount = Math.max(1, ...(data?.statuses.map((row) => row.entryCount) ?? [1]));

  return <AdminOperationsWorkspace
    arabic={ar}
    eyebrow={ar ? "حالة دفتر المدفوعات" : "PAYMENT LEDGER STATE"}
    title={ar ? "العمليات المالية" : "Finance operations"}
    description={ar ? "إجماليات حقيقية من إدخالات الدفتر المرتبطة بالحجوزات، دون بيانات المرضى أو تفاصيل الرعاية." : "Live aggregates from booking-linked ledger entries, without patient identity or care details."}
    boundaryTitle={ar ? "لا توجد حركة أموال" : "No money movement"}
    boundaryDescription={ar ? "تقرأ هذه الصفحة حالات الدفتر المسجلة فقط ولا تنفذ تحصيلاً أو استرداداً أو تسوية." : "This page reads recorded ledger states only. It cannot charge, refund, reconcile, or settle funds."}
    companionHref="/admin/audit"
    companionLabel={ar ? "فتح سجل التدقيق" : "Open audit ledger"}
    bodyClassName="finance-workspace"
    actions={<><Action icon="refresh" disabled={loading} onClick={() => void refresh()}>{ar ? "تحديث" : "Refresh"}</Action><Action icon="records" disabled={!data} onClick={exportAggregate}>{ar ? "تصدير CSV" : "Export CSV"}</Action></>}
  >
      <div className="finance-banner"><span>▣</span><p><b>{ar ? "القيمة المسجلة لا تعني أن المال تحرك" : "Recorded value does not prove money moved"}</b>{ar ? "ينشئ الحجز إدخالاً بحالة «غير محصّل» وبقيمة الخدمة المنشورة. لا تُعتبر القيمة مدفوعة إلا بعد حدث مزود موقّع." : "Booking creates a not-charged entry using the published service fee. Value is counted as paid only after a signed provider event."}</p><i>{data?.paymentProvider.enabled ? `${data.paymentProvider.provider.toUpperCase()} · ${data.paymentProvider.mode?.toUpperCase()}` : (ar ? "المزود غير نشط" : "PROVIDER INACTIVE")}</i></div>

      {loading && !data ? <WorkspaceState tone="loading" title={ar ? "جارٍ تحميل دفتر المدفوعات" : "Loading payment ledger"} description={ar ? "يتم التحقق من دور مسؤول المنصة." : "Verifying the platform administrator role."}/> : error ? <WorkspaceState tone={error === "forbidden" ? "restricted" : "error"} title={error === "auth" ? (ar ? "يلزم تسجيل الدخول" : "Sign in required") : error === "forbidden" ? (ar ? "دور مسؤول المنصة مطلوب" : "Platform administrator access required") : (ar ? "تعذر تحميل الدفتر" : "Ledger could not be loaded")} description={error === "forbidden" ? (ar ? "يجب تعيين دور مسؤول منصة نشط لهذا الحساب." : "This account must have an active platform administrator role.") : (ar ? "أعد المحاولة أو افتح الدعم." : "Try again or open support if the problem continues.")} actionHref={error === "auth" ? "/auth" : error === "forbidden" ? "/admin/access" : "/support"} actionLabel={error === "auth" ? (ar ? "تسجيل الدخول" : "Sign in") : error === "forbidden" ? (ar ? "مراجعة الوصول" : "Review access") : (ar ? "فتح الدعم" : "Open support")}/> : data && <>
        <section className="finance-metrics live-finance-metrics"><article><span>▤</span><div><b>{data.metrics.totalEntries}</b><p>{ar ? "إدخالات الدفتر" : "Ledger entries"}</p></div></article><article><span>Q</span><div><b>{qar(data.metrics.recordedAmountQar, ar)}</b><p>{ar ? "قيمة مواعيد مسجلة" : "Recorded appointment value"}</p></div></article><article><span>✓</span><div><b>{qar(data.metrics.paidAmountQar, ar)}</b><p>{ar ? "مسجل كمدفوع" : "Recorded as paid"}</p></div></article><article><span>↩</span><div><b>{qar(data.metrics.recordedRefundAmountQar, ar)}</b><p>{ar ? "قيمة استرداد مسجلة" : "Recorded refund value"}</p></div></article></section>
        {data.metrics.totalEntries === 0 ? <section className="finance-live-state finance-empty"><span>▤</span><h2>{ar ? "لا توجد إدخالات دفتر بعد" : "No ledger entries yet"}</h2><p>{ar ? "سيتم إنشاء الإدخال الأول عندما يُحجز موعد بخدمة منشورة." : "The first entry will be created when an appointment is booked against a published service."}</p><a href="/admin">{ar ? "العودة إلى العمليات" : "Return to operations"}</a></section> : <section className="live-ledger-panel"><div className="section-head"><div><h2>{ar ? "توزيع حالات الدفتر" : "Ledger status distribution"}</h2><p>{ar ? "حالات مسجلة على الخادم فقط" : "Only server-recorded states are shown"}</p></div><span>{data.metrics.providerReferencedEntries} {ar ? "بمرجع مزود" : "with provider reference"}</span></div><div className="live-ledger-table"><header><span>{ar ? "الحالة" : "Status"}</span><span>{ar ? "الإدخالات" : "Entries"}</span><span>{ar ? "القيمة المسجلة" : "Recorded value"}</span><span>{ar ? "قيمة الاسترداد" : "Refund value"}</span><span>{ar ? "آخر تحديث" : "Latest update"}</span></header>{data.statuses.map((row) => <article key={row.status}><div><i className={row.status}/><span><b>{label(row.status)}</b><small>{ar ? explanations[row.status][1] : explanations[row.status][0]}</small></span></div><strong>{row.entryCount}</strong><span>{qar(row.recordedAmountQar, ar)}</span><span>{qar(row.refundAmountQar, ar)}</span><time>{row.latestUpdate ? new Intl.DateTimeFormat(ar ? "ar-QA" : "en-QA", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Qatar" }).format(new Date(row.latestUpdate)) : (ar ? "لا يوجد" : "None")}</time><p><ProgressMeter value={row.entryCount} max={largestCount} label={`${label(row.status)} ${row.entryCount} ${ar ? "إدخالات" : "entries"}`} /></p></article>)}</div></section>}
        <section className="finance-boundaries"><article><span>↔</span><div><h2>{ar ? "تأكيد المزود والمطابقة" : "Provider confirmation and reconciliation"}</h2><p>{data.paymentProvider.enabled ? (ar ? "تُعتمد تغييرات الدفتر من أحداث Stripe الموقّعة. تبقى مطابقة كشف البنك والتسوية خارج التطبيق." : "Ledger changes are accepted from signed Stripe events. Bank-statement reconciliation and settlement remain outside the application.") : (ar ? "بوابة الدفع غير مفعلة. لا توجد مطابقة كشف بنك أو حساب مستحقات لمقدم الخدمة." : "The payment gateway is inactive. No bank-statement or provider-payable reconciliation is connected.")}</p><small>{data.metrics.processorEventsReceived} {ar ? "حدث مزود مسجل" : "provider events recorded"} · {data.metrics.processorEventsFailed} {ar ? "فشل معالجة" : "processing failures"}</small></div><b>{data.paymentProvider.webhookReady ? (ar ? "التوقيع جاهز" : "Signed webhook ready") : (ar ? "غير نشط" : "Inactive")}</b></article><article><span>↩</span><div><h2>{ar ? "تنفيذ الاسترداد" : "Refund execution"}</h2><p>{ar ? "يمكن للدفتر تسجيل استرداد أكده المزود، لكنه لا يبدأ إرسال الأموال تلقائياً." : "The ledger can record a provider-confirmed refund, but Qivaya does not initiate money movement automatically."}</p></div><b>{data.metrics.pendingRefundEntries ? `${data.metrics.pendingRefundEntries} ${ar ? "معلّق" : "recorded pending"}` : (ar ? "لا يوجد معلّق" : "None pending")}</b></article></section>
        <footer className="finance-footer live-finance-footer"><span>ⓘ</span><p>{ar ? "كل عرض لهذه الإجماليات مسجل في سجل التدقيق. لا تحتوي هذه الصفحة على أسماء المرضى أو مراجع المواعيد." : "Every view of these aggregates is audited. This page contains no patient names or appointment references."}</p><a href="/admin/audit">{ar ? "فتح سجل التدقيق" : "Open audit ledger"}</a></footer>
      </>}
  </AdminOperationsWorkspace>;
}
