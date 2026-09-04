"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import ModalLayer from "@/app/ui/ModalLayer";
import { Action, ActionLink, EmptyState, PageHeading, SectionHeading, StatusBadge, Surface, Workspace } from "@/app/ui/Workspace";
import { reyatiDate, reyatiLabel } from "@/lib/reyati-i18n";
import styles from "@/app/ui/operations.module.css";

type Appointment = {
  id: string; providerId: string; serviceLocationId: string | null; providerName: string; specialty: string;
  facilityId: string | null; facilityName: string | null; scheduledStart: string; scheduledEnd: string;
  mode: string; status: string; cancelledAt: string | null; version: number;
};

const terminalStatuses = ["cancelled", "completed", "declined", "no_show"];

async function request(init?: RequestInit) {
  const subjectUserId = new URLSearchParams(window.location.search).get("subjectUserId");
  const endpoint = subjectUserId ? `/api/appointments?subjectUserId=${encodeURIComponent(subjectUserId)}` : "/api/appointments";
  const response = await fetch(endpoint, init);
  const payload = await response.json().catch(() => ({})) as { appointments?: Appointment[]; appointment?: unknown; delegated?: boolean; message?: string; error?: string };
  if (response.status === 401) {
    window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(`/appointments${window.location.search}`)}`);
    throw new Error("Authentication required");
  }
  if (!response.ok) {
    const error = new Error(payload.message || payload.error || "Request failed");
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return { ...payload, requestedSubjectUserId: subjectUserId };
}

function initials(name: string) { return name.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase(); }
function statusTone(status: string): "neutral" | "success" | "warning" | "danger" {
  if (["completed", "confirmed"].includes(status)) return "success";
  if (status === "pending") return "warning";
  if (["cancelled", "declined", "no_show"].includes(status)) return "danger";
  return "neutral";
}
function lifecycleSteps(status: string, ar: boolean) {
  if (status === "pending") return [
    { label: ar ? "تم إرسال الطلب" : "Request sent", state: "current" },
    { label: ar ? "مراجعة مقدم الرعاية" : "Provider review", state: "next" },
    { label: ar ? "التأكيد" : "Confirmation", state: "next" },
  ];
  if (status === "confirmed") return [
    { label: ar ? "تم إرسال الطلب" : "Request sent", state: "done" },
    { label: ar ? "تم التأكيد" : "Confirmed", state: "current" },
    { label: ar ? "الاستعداد للزيارة" : "Prepare for visit", state: "next" },
  ];
  return [];
}

export default function Appointments() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const statusLabel = (status: string) => reyatiLabel(status, lang);
  const [items, setItems] = useState<Appointment[]>([]);
  const [tab, setTab] = useState<"upcoming" | "history">("upcoming");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [confirmCancellation, setConfirmCancellation] = useState(false);
  const [referenceTime] = useState(() => Date.now());
  const [cancelling, setCancelling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [subjectUserId, setSubjectUserId] = useState<string | null>(null);
  const [delegated, setDelegated] = useState(false);

  const load = useCallback(async (signal?: AbortSignal, quiet = false) => {
    if (!quiet) setLoading(true);
    setError("");
    try {
      const payload = await request({ cache: "no-store", signal });
      const nextItems = payload.appointments ?? [];
      setItems(nextItems);
      setSelected((current) => current ? nextItems.find((item) => item.id === current.id) ?? current : null);
      setDelegated(Boolean(payload.delegated));
      setSubjectUserId(payload.requestedSubjectUserId);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setError(ar ? "المواعيد غير متاحة مؤقتاً" : caught instanceof Error ? caught.message : "Appointments unavailable");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [ar]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void load(controller.signal); });
    return () => controller.abort();
  }, [load]);

  const upcoming = useMemo(() => items.filter((item) => new Date(item.scheduledEnd).valueOf() > referenceTime && !terminalStatuses.includes(item.status)).sort((a, b) => new Date(a.scheduledStart).valueOf() - new Date(b.scheduledStart).valueOf()), [items, referenceTime]);
  const history = useMemo(() => items.filter((item) => new Date(item.scheduledEnd).valueOf() <= referenceTime || terminalStatuses.includes(item.status)).sort((a, b) => new Date(b.scheduledStart).valueOf() - new Date(a.scheduledStart).valueOf()), [items, referenceTime]);
  const visible = tab === "upcoming" ? upcoming : history;
  const providersPath = subjectUserId ? `/providers?subjectUserId=${encodeURIComponent(subjectUserId)}` : "/providers";
  const hasPending = items.some((item) => item.status === "pending");
  const selectedLifecycle = selected ? lifecycleSteps(selected.status, ar) : [];

  useEffect(() => {
    if (!hasPending) return;
    const interval = window.setInterval(() => { void load(undefined, true); }, 15_000);
    return () => window.clearInterval(interval);
  }, [hasPending, load]);

  function rebookPath(item: Appointment) {
    const params = new URLSearchParams({ providerId: item.providerId });
    if (item.serviceLocationId) params.set("serviceLocationId", item.serviceLocationId);
    if (subjectUserId) params.set("subjectUserId", subjectUserId);
    return `/providers?${params}`;
  }

  async function cancelAppointment() {
    if (!selected || cancelling) return;
    setCancelling(true); setError("");
    try {
      await request({ method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel", appointmentId: selected.id, version: selected.version, subjectUserId }) });
      setConfirmCancellation(false); setSelected(null);
      setNotice(ar ? "تم إلغاء الموعد وتحرير الوقت. يمكنك الآن اختيار موعد جديد." : "Appointment cancelled and schedule released. You can now choose a new time.");
      await load();
    } catch (caught) { setError(ar ? "تعذر إلغاء الموعد" : caught instanceof Error ? caught.message : "Appointment could not be cancelled"); }
    finally { setCancelling(false); }
  }

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace><div className={styles.stack}>
      <PageHeading eyebrow={ar ? "رحلة رعايتك" : "Your care journey"} title={ar ? "المواعيد" : "Appointments"} description={ar ? "حجوزات مملوكة لحسابك وحالتها الحالية وضوابط آمنة لدورة حياتها." : "Account-owned bookings, current status, and safe lifecycle controls."} actions={<ActionLink variant="primary" icon="calendar" href={providersPath}>{ar ? "حجز موعد جديد" : "Book appointment"}</ActionLink>} />
      {delegated && <div className={styles.note}><span className={styles.noteIcon}><Icon name="shield"/></span><p><b>{ar ? "إدارة المواعيد بموافقة." : "Managing appointments with consent."}</b>{ar ? "يمكنك العرض والحجز والإلغاء فقط أثناء سريان الإذن. يتم تدقيق كل إجراء مفوّض." : "You can view, book, and cancel only while the revocable permission remains active. Every delegated action is audited."}</p></div>}
      <Surface>
        <SectionHeading title={ar ? "مواعيدك" : "Your appointments"} description={ar ? "أحدث حالة من جدول مقدم الرعاية." : "The latest state from your provider’s schedule."} action={<Action variant="quiet" icon="refresh" aria-label={ar ? "تحديث حالة المواعيد" : "Refresh appointment status"} disabled={loading} onClick={() => void load()}>{ar ? "تحديث" : "Refresh"}</Action>} />
        <div className={styles.tabs}>
          <div className={styles.tabList} role="tablist" aria-label={ar ? "فلاتر المواعيد" : "Appointment filters"}>
            <button role="tab" aria-selected={tab === "upcoming"} className={`${styles.tab} ${tab === "upcoming" ? styles.tabActive : ""}`} onClick={() => setTab("upcoming")}>{ar ? "القادمة" : "Upcoming"}<span>{upcoming.length}</span></button>
            <button role="tab" aria-selected={tab === "history"} className={`${styles.tab} ${tab === "history" ? styles.tabActive : ""}`} onClick={() => setTab("history")}>{ar ? "السجل" : "History"}<span>{history.length}</span></button>
          </div>
          <ActionLink variant="quiet" icon="help" href="/support">{ar ? "الدعم" : "Support"}</ActionLink>
        </div>
        {loading ? <div className={styles.emptyWrap}><EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل مواعيدك…" : "Loading your appointments…"}/></div>
          : error ? <div className={styles.emptyWrap} role="alert"><EmptyState icon="info" title={ar ? "حالة الموعد غير متاحة" : "Appointment status unavailable"} description={ar ? "حاول مرة أخرى قبل الاعتماد على هذه القائمة." : "Try again before relying on this list."}><Action onClick={() => void load()}>{ar ? "حاول مرة أخرى" : "Try again"}</Action></EmptyState></div>
          : visible.length === 0 ? <div className={styles.emptyWrap}><EmptyState icon="calendar" title={tab === "upcoming" ? (ar ? "لا توجد مواعيد قادمة" : "No upcoming appointments") : (ar ? "لا يوجد سجل مواعيد" : "No appointment history")} description={tab === "upcoming" ? (ar ? "اختر مقدم رعاية موثّقاً وموعداً منشوراً عندما تكون مستعداً." : "Choose a verified provider and a published time when you are ready.") : (ar ? "ستظهر المواعيد المكتملة والملغاة هنا." : "Completed and cancelled appointments will appear here.")}>{tab === "upcoming" && <ActionLink variant="primary" href={providersPath}>{ar ? "ابحث عن رعاية" : "Find care"}</ActionLink>}</EmptyState></div>
          : <div className={styles.list}>{visible.map((item) => {
            const start = new Date(item.scheduledStart);
            const canCancel = tab === "upcoming" && ["pending", "confirmed"].includes(item.status) && start.valueOf() > referenceTime;
            return <article className={styles.row} key={item.id}>
              <div className={styles.dateBlock}><b>{reyatiDate(start, lang, { day: "2-digit" })}</b><span>{reyatiDate(start, lang, { month: "short" }).toUpperCase()}</span></div>
              <div className={styles.person}><span className={styles.avatar}>{initials(item.providerName)}</span><div><p>{reyatiDate(start, lang, { weekday: "long", hour: "numeric", minute: "2-digit" })}</p><h3>{item.providerName}</h3><small>{item.specialty} · {item.facilityName || (item.mode === "video" ? (ar ? "استشارة فيديو" : "Video consultation") : (ar ? "المنشأة قيد التأكيد" : "Facility pending"))}</small></div></div>
              <span data-row-status><StatusBadge tone={statusTone(item.status)}>{statusLabel(item.status)}</StatusBadge></span>
              <div className={styles.rowActions}><Action onClick={() => setSelected(item)}>{ar ? "عرض التفاصيل" : "View details"}</Action>{item.status === "completed" && <ActionLink href={`/wallet?appointmentId=${encodeURIComponent(item.id)}`}>{ar ? "سجل الزيارة" : "Visit record"}</ActionLink>}{canCancel && <Action variant="quiet" onClick={() => setSelected(item)}>{ar ? "إلغاء" : "Cancel"}</Action>}</div>
            </article>;
          })}</div>}
      </Surface>
    </div></Workspace>
    {selected && <ModalLayer aria-label={ar ? "تفاصيل الموعد" : "Appointment details"}><section className={`${styles.drawer} modal`}><button className="modal-close" onClick={() => { setConfirmCancellation(false); setSelected(null); }} aria-label={ar ? "إغلاق" : "Close"}>×</button><p className={styles.drawerEyebrow}>{ar ? "تفاصيل الموعد" : "Appointment detail"}</p><h2>{reyatiDate(selected.scheduledStart, lang, { dateStyle: "full", timeStyle: "short" })}</h2><div className={styles.drawerPerson}><span className={styles.avatar}>{initials(selected.providerName)}</span><div><b>{selected.providerName}</b><small>{selected.specialty} · {selected.facilityName || statusLabel(selected.mode)}</small></div></div>{selectedLifecycle.length > 0 && <section className={styles.lifecycle}><header><b>{selected.status === "pending" ? (ar ? "بانتظار مراجعة مقدم الرعاية" : "Awaiting provider review") : (ar ? "تم تأكيد موعدك" : "Your appointment is confirmed")}</b><small>{selected.status === "pending" ? (ar ? "يتم تحديث الحالة تلقائياً." : "Status refreshes automatically.") : (ar ? "استعد للزيارة أو راسل فريق الرعاية." : "Prepare for the visit or message your care team.")}</small></header><ol>{selectedLifecycle.map((step) => <li data-state={step.state} key={step.label}><span>{step.state === "done" ? "✓" : ""}</span><b>{step.label}</b></li>)}</ol></section>}<dl className={styles.details}><div><dt>{ar ? "الحالة" : "Status"}</dt><dd><StatusBadge tone={statusTone(selected.status)}>{statusLabel(selected.status)}</StatusBadge></dd></div><div><dt>{ar ? "نوع الزيارة" : "Visit mode"}</dt><dd>{statusLabel(selected.mode)}</dd></div><div><dt>{ar ? "المرجع" : "Reference"}</dt><dd>{selected.id}</dd></div><div><dt>{ar ? "ينتهي" : "Ends"}</dt><dd>{reyatiDate(selected.scheduledEnd, lang, { hour: "numeric", minute: "2-digit" })}</dd></div></dl><div className={styles.policy}><b>{ar ? "تتم إدارة حالة الدفع بشكل منفصل." : "Payment status is managed separately."}</b>{ar ? "لمنع الحجز المزدوج، ألغِ هذا الموعد أولاً قبل اختيار وقت جديد. الإلغاء لا يثبت استرداداً." : "To prevent double booking, cancel this appointment first before choosing a new time. Cancellation does not prove a refund."}</div><div className={styles.drawerActions}>{["pending", "confirmed"].includes(selected.status) && new Date(selected.scheduledStart).valueOf() > referenceTime && <Action variant="quiet" onClick={() => setConfirmCancellation(true)}>{ar ? "إلغاء الموعد" : "Cancel appointment"}</Action>}{["cancelled", "declined", "no_show"].includes(selected.status) && <ActionLink href={rebookPath(selected)}>{ar ? "اختر موعداً جديداً" : "Choose a new time"}</ActionLink>}{selected.status === "confirmed" && <><ActionLink href={`/appointment-preparation?appointmentId=${encodeURIComponent(selected.id)}`}>{ar ? "الاستعداد للزيارة" : "Prepare for visit"}</ActionLink><ActionLink href="/messages">{ar ? "مراسلة فريق الرعاية" : "Message care team"}</ActionLink>{selected.mode === "video" && <ActionLink variant="primary" href={`/virtual-care?appointmentId=${encodeURIComponent(selected.id)}`}>{ar ? "فتح الرعاية الافتراضية" : "Open virtual care"}</ActionLink>}</>}</div></section></ModalLayer>}
    <ConfirmActionDialog locale={lang} open={Boolean(selected && confirmCancellation)} title={ar ? "إلغاء هذا الموعد؟" : "Cancel this appointment?"} description={ar ? "سيتم إخطار مقدم الرعاية وتحرير الوقت المحجوز فوراً." : "The provider will be notified and the reserved time will be released immediately."} consequence={ar ? "هذا لا يثبت استرداد دفعة. تتم إدارة حالة الدفع بشكل منفصل." : "This does not prove a payment was refunded. Payment status is handled separately."} confirmLabel={ar ? "إلغاء الموعد" : "Cancel appointment"} busyLabel={ar ? "جارٍ الإلغاء…" : "Cancelling…"} busy={cancelling} onCancel={() => setConfirmCancellation(false)} onConfirm={() => void cancelAppointment()}/>
    {notice && <div className={styles.toast} role="status"><Icon name="check"/>{notice}<button onClick={() => setNotice("")} aria-label={ar ? "إخفاء" : "Dismiss"}>×</button></div>}
  </main>;
}
