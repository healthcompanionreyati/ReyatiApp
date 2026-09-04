"use client";

import ModalLayer from "@/app/ui/ModalLayer";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { Action, ActionLink, EmptyState, PageHeading, SectionHeading, StatusBadge, Surface, Workspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";

type LedgerEntry = {
  ledgerId: string | null;
  appointmentId: string;
  appointmentStatus: string;
  scheduledStart: string;
  providerName: string;
  specialty: string;
  facilityName: string | null;
  amountQar: number | null;
  currency: string;
  paymentStatus: string;
  providerReference: string | null;
  refundAmountQar: number | null;
  statusUpdatedAt: string | null;
  ledgerVersion: number | null;
  dispute: { id:string; amountMinor:number; currency:string; reasonCode:string; status:string; evidenceDueAt:string|null; updatedAt:string; closedAt:string|null } | null;
};

type PaymentProvider = {
  provider: "stripe";
  enabled: boolean;
  mode: "test" | "live" | null;
  checkoutReady: boolean;
  webhookReady: boolean;
  reason: "activation_disabled" | "configuration_incomplete" | "mode_mismatch" | null;
};

type Filter = "all" | "not_charged" | "paid" | "refunds" | "unavailable";

function label(value: string, ar = false) {
  const labels: Record<string, string> = {
    not_charged: "No charge recorded",
    unavailable: "Status unavailable",
    authorized: "Authorized",
    refund_pending: "Refund confirmed — pending",
    refunded: "Refunded",
    failed: "Payment failed",
  };
  const arabic: Record<string, string> = { not_charged: "لا توجد رسوم مسجلة", unavailable: "الحالة غير متاحة", authorized: "مصرح", refund_pending: "تم تأكيد الاسترداد — قيد الانتظار", refunded: "تم الاسترداد", failed: "فشل الدفع", paid: "مدفوع", pending: "قيد الانتظار", confirmed: "مؤكد", cancelled: "ملغي" };
  return ar ? arabic[value] || value.replaceAll("_", " ") : labels[value] || value.replaceAll("_", " ").replace(/^./, (character) => character.toUpperCase());
}

function formatMoney(amount: number | null, currency = "QAR", ar = false) {
  return amount === null ? (ar ? "المبلغ غير متاح" : "Amount unavailable") : `${currency} ${amount.toLocaleString(ar ? "ar-QA" : "en-QA")}`;
}

function formatDate(value: string, ar = false) {
  return new Intl.DateTimeFormat(ar ? "ar-QA" : "en-QA", { timeZone: "Asia/Qatar", dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function Payments() {
  const [lang] = useReyatiLocale(); const ar = lang === "ar";
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<LedgerEntry | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [delegated, setDelegated] = useState(false);
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const loadPayments = useCallback(async (signal?: AbortSignal, quiet = false) => {
    if (!quiet) setLoading(true); setError("");
    const subjectUserId = new URLSearchParams(window.location.search).get("subjectUserId");
    const endpoint = subjectUserId ? `/api/patient/payments?subjectUserId=${encodeURIComponent(subjectUserId)}` : "/api/patient/payments";
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal });
      const payload = await response.json().catch(() => ({})) as { entries?: LedgerEntry[]; paymentProvider?: PaymentProvider; delegated?: boolean; error?: string };
      if (response.status === 401) {
        const returnTo = `/payments${window.location.search}`;
        window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(returnTo)}`);
        return;
      }
      if (!response.ok) throw new Error(payload.error || "Payment records are temporarily unavailable.");
      setEntries(payload.entries || []); setDelegated(payload.delegated === true); setPaymentProvider(payload.paymentProvider || null);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setError(caught instanceof Error ? caught.message : "Payment records are temporarily unavailable.");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const checkout = new URLSearchParams(window.location.search).get("checkout");
    queueMicrotask(() => {
      if (checkout === "success") setNotice(ar ? "تم إرسال الدفع. ننتظر الآن تأكيداً موقّعاً من مزود الدفع." : "Payment submitted. Waiting for signed provider confirmation.");
      if (checkout === "cancelled") setNotice(ar ? "تم إغلاق الدفع دون تغيير سجل الدفع." : "Checkout closed without changing your payment record.");
      if (!controller.signal.aborted) void loadPayments(controller.signal);
    });
    return () => controller.abort();
  }, [ar, loadPayments]);

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get("checkout")) return;
    const timer = window.setInterval(() => void loadPayments(undefined, true), 4000);
    const stop = window.setTimeout(() => window.clearInterval(timer), 20000);
    return () => { window.clearInterval(timer); window.clearTimeout(stop); };
  }, [loadPayments]);

  async function startCheckout(entry: LedgerEntry) {
    if (!entry.ledgerId || delegated || !paymentProvider?.enabled) return;
    setPayingId(entry.ledgerId); setError("");
    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ ledgerEntryId: entry.ledgerId }),
      });
      const payload = await response.json().catch(() => ({})) as { checkout?: { url?: string }; message?: string; error?: string };
      if (response.status === 401) {
        window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(`/payments${window.location.search}`)}`);
        return;
      }
      if (!response.ok || !payload.checkout?.url) throw new Error(payload.message || "Secure checkout is temporarily unavailable.");
      window.location.assign(payload.checkout.url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Secure checkout is temporarily unavailable.");
      setPayingId(null);
    }
  }

  const visible = useMemo(() => entries.filter((entry) => {
    const matchesFilter = filter === "all" || entry.paymentStatus === filter || (filter === "refunds" && ["refund_pending", "refunded"].includes(entry.paymentStatus));
    const normalized = query.trim().toLowerCase();
    return matchesFilter && (!normalized || `${entry.providerName} ${entry.specialty} ${entry.appointmentId} ${entry.providerReference || ""}`.toLowerCase().includes(normalized));
  }), [entries, filter, query]);

  const paidTotal = entries.filter((entry) => entry.paymentStatus === "paid").reduce((sum, entry) => sum + (entry.amountQar || 0), 0);
  const notChargedTotal = entries.filter((entry) => entry.paymentStatus === "not_charged").reduce((sum, entry) => sum + (entry.amountQar || 0), 0);
  const refunds = entries.filter((entry) => ["refund_pending", "refunded"].includes(entry.paymentStatus)).length;

  const paymentTone = (status: string): "neutral" | "success" | "warning" | "danger" => status === "paid" || status === "refunded" ? "success" : status === "failed" ? "danger" : status === "authorized" || status === "refund_pending" ? "warning" : "neutral";
  return <main className={ui.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace><div className={ui.stack}>
      <PageHeading eyebrow={ar ? "حالة مالية مملوكة للحساب" : "Account-owned financial status"} title={ar ? "المدفوعات والفواتير" : "Payments & billing"} description={ar ? "اطلع على حالة الدفع المسجلة لكل موعد دون الخلط بين تغييرات الجدول وعمليات الاسترداد." : "See the recorded payment state tied to each appointment—without confusing schedule changes with refunds."} actions={<><ActionLink href="/payment-receipts" icon="records">{ar ? "الإيصالات" : "Receipts"}</ActionLink><ActionLink href="/payment-support" variant="quiet">{ar ? "دعم المدفوعات" : "Payment support"}</ActionLink></>} />
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="shield" /></span><div><b>{paymentProvider?.enabled ? (ar ? "الدفع الآمن متاح" : "Secure checkout is available") : (ar ? "لم يتم تفعيل مزود الدفع بعد" : "The payment provider is not active yet")}</b><p>{paymentProvider?.enabled ? (ar ? "تتم معالجة بيانات البطاقة في صفحة Stripe المستضافة، وتتغير الحالة فقط بعد تأكيد موقّع." : "Card details are handled on Stripe’s hosted checkout; status changes only after signed provider confirmation.") : (ar ? "تُعرض الأسعار المنشورة كسجل غير محصّل ولن تؤكد كيفايا دفعاً أو استرداداً دون تأكيد موثوق." : "Published fees remain uncollected records. Qivaya never confirms payment or refund without trusted provider confirmation.")}</p></div></div>
      {notice && <div className={`${ui.feedback} ${ui.feedbackSuccess}`}><p>{notice}</p><Action variant="quiet" onClick={() => setNotice("")}>{ar ? "إغلاق" : "Dismiss"}</Action></div>}
      {delegated && <div className={ui.feedback}><p>{ar ? "أنت تعرض حالة الدفع عبر صلاحية مدفوعات نشطة وقابلة للإلغاء." : "You are viewing payment status through an active, revocable payments permission."}</p></div>}
      <div className={ui.statGrid}><article className={ui.statCard}><span className={ui.statIcon}><Icon name="check" /></span><div><b>{formatMoney(paidTotal, "QAR", ar)}</b><p>{ar ? "مدفوع مؤكد" : "Confirmed paid"}</p><small>{ar ? "من القيود المدفوعة فقط" : "Recorded paid entries only"}</small></div></article><article className={ui.statCard}><span className={ui.statIcon}><Icon name="info" /></span><div><b>{formatMoney(notChargedTotal, "QAR", ar)}</b><p>{ar ? "لا توجد رسوم مسجلة" : "No charge recorded"}</p><small>{ar ? "أسعار منشورة وليست أموالاً محصلة" : "Published fees, not collected funds"}</small></div></article><article className={ui.statCard}><span className={ui.statIcon}><Icon name="refresh" /></span><div><b>{refunds}</b><p>{ar ? "عمليات الاسترداد" : "Recorded refunds"}</p><small>{ar ? "حالات مؤكدة من مقدم الرعاية" : "Provider-confirmed states only"}</small></div></article></div>
      <Surface>
        <SectionHeading title={ar ? "سجل مدفوعات المواعيد" : "Appointment payment ledger"} description={ar ? "تظهر هنا فقط المواعيد المملوكة لحساب المريض المسجل." : "Only appointments owned by your signed-in patient account appear here."} />
        <div className={ui.tabs}><div className={ui.tabList}>{(["all", "not_charged", "paid", "refunds", "unavailable"] as Filter[]).map((item) => <button className={`${ui.tab} ${filter === item ? ui.tabActive : ""}`} key={item} onClick={() => setFilter(item)}>{item === "all" ? (ar ? "الكل" : "All") : item === "refunds" ? (ar ? "الاستردادات" : "Refunds") : label(item, ar)}</button>)}</div><label className={ui.searchField}><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label={ar ? "البحث في سجلات الدفع" : "Search payment records"} placeholder={ar ? "مقدم الرعاية أو المرجع" : "Provider or reference"}/></label></div>
        {error && <div className={`${ui.feedback} ${ui.feedbackError}`}><p>{error}</p><Action onClick={() => void loadPayments()}>{ar ? "حاول مرة أخرى" : "Try again"}</Action></div>}
        {loading ? <EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل سجل مدفوعاتك" : "Loading your payment ledger"} /> : error ? <EmptyState icon="info" title={ar ? "حالة الدفع غير متاحة" : "Payment status unavailable"} description={ar ? "حاول مرة أخرى قبل الاعتماد على حالة الدفع أو الاسترداد." : "Try again before relying on payment or refund status."} /> : visible.length === 0 ? <EmptyState icon="records" title={query || filter !== "all" ? (ar ? "لا توجد قيود مطابقة" : "No matching entries") : (ar ? "لا توجد سجلات دفع بعد" : "No appointment payment records yet")} description={ar ? "ستظهر الحالة بعد الحجز مع مقدم رعاية ينشر سعراً." : "Payment status appears after booking with a provider that publishes a fee."}><ActionLink href="/providers">{ar ? "ابحث عن رعاية" : "Find care"}</ActionLink></EmptyState> : <div className={ui.list}>{visible.map((entry) => <button className={ui.row} key={entry.appointmentId} onClick={() => setSelected(entry)}><span className={ui.dateBlock}><b>{new Date(entry.scheduledStart).toLocaleDateString(ar ? "ar-QA" : "en-QA", { day: "2-digit" })}</b><span>{new Date(entry.scheduledStart).toLocaleDateString(ar ? "ar-QA" : "en-QA", { month: "short" })}</span></span><span className={ui.person}><span className={ui.avatar}>{entry.providerName.slice(0, 2).toUpperCase()}</span><span><b>{entry.providerName}</b><small>{entry.specialty} · {entry.facilityName || (ar ? "المنشأة غير مسجلة" : "Facility not recorded")}{entry.dispute ? ` · ${ar ? "نزاع دفع" : "Payment dispute"}` : ""}</small></span></span><span className={ui.rowMeta}>{formatMoney(entry.amountQar, entry.currency, ar)}</span><StatusBadge tone={paymentTone(entry.paymentStatus)}>{label(entry.paymentStatus, ar)}</StatusBadge></button>)}</div>}
      </Surface>
    </div></Workspace>
    {selected && <ModalLayer onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><section className={`${ui.drawer} modal`}><button className="modal-close" onClick={() => setSelected(null)} aria-label={ar ? "إغلاق" : "Close"}>×</button><p className={ui.drawerEyebrow}>{ar ? "سجل حالة الدفع" : "Payment status record"}</p><h2>{formatMoney(selected.amountQar, selected.currency, ar)}</h2><StatusBadge tone={paymentTone(selected.paymentStatus)}>{label(selected.paymentStatus, ar)}</StatusBadge>{selected.dispute && <div className={`${ui.feedback} ${ui.feedbackError}`}><p><b>{ar ? "نزاع دفع مسجل" : "Payment dispute recorded"}</b><br/>{ar ? `الحالة الحالية: ${label(selected.dispute.status, true)}.` : `Current status: ${label(selected.dispute.status)}.`}</p></div>}<dl className={ui.details}><div><dt>{ar ? "مقدم الرعاية" : "Provider"}</dt><dd>{selected.providerName}</dd></div><div><dt>{ar ? "الموعد" : "Appointment"}</dt><dd>{formatDate(selected.scheduledStart, ar)}</dd></div><div><dt>{ar ? "حالة الموعد" : "Appointment status"}</dt><dd>{label(selected.appointmentStatus, ar)}</dd></div><div><dt>{ar ? "مرجع الدفع" : "Payment reference"}</dt><dd>{selected.providerReference || (ar ? "لا يوجد مرجع" : "No provider reference recorded")}</dd></div><div><dt>{ar ? "مبلغ الاسترداد" : "Refund amount"}</dt><dd>{selected.refundAmountQar === null ? (ar ? "لا يوجد استرداد مؤكد" : "No confirmed refund") : formatMoney(selected.refundAmountQar, selected.currency, ar)}</dd></div></dl><div className={ui.policy}><b>{ar ? "حالات الموعد والدفع والنزاع منفصلة." : "Schedule, payment, and dispute states are separate."}</b>{ar ? "إلغاء الموعد لا يثبت تحصيل المال أو استحقاق الاسترداد." : "Cancelling an appointment does not prove collection or refund eligibility."}</div><div className={ui.drawerActions}>{paymentProvider?.enabled && !delegated && selected.ledgerId && ["not_charged", "failed"].includes(selected.paymentStatus) && <Action variant="primary" disabled={payingId === selected.ledgerId} onClick={() => void startCheckout(selected)}>{payingId === selected.ledgerId ? (ar ? "جارٍ فتح الدفع…" : "Opening checkout…") : (ar ? "ادفع بأمان" : "Pay securely")}</Action>}<ActionLink href={`/payment-support${selected.ledgerId ? `?ledgerEntryId=${encodeURIComponent(selected.ledgerId)}` : ""}`}>{ar ? "اسأل عن هذه الدفعة" : "Ask about this payment"}</ActionLink>{["paid", "refunded"].includes(selected.paymentStatus) && <Action onClick={() => window.print()}>{ar ? "طباعة السجل" : "Print record"}</Action>}</div></section></ModalLayer>}
  </main>;
}
