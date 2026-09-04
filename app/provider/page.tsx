"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon, { navigationIcon } from "@/app/ui/Icon";
import ModalLayer from "@/app/ui/ModalLayer";
import { Action, ActionLink, EmptyState, PageHeading, SectionHeading, StatusBadge, Surface, Workspace } from "@/app/ui/Workspace";
import { reyatiDate, reyatiLabel, reyatiNumber } from "@/lib/reyati-i18n";
import styles from "@/app/ui/operations.module.css";

type Appointment = { id: string; patientName: string; providerId: string; serviceLocationId: string | null; scheduledStart: string; scheduledEnd: string; mode: "in_person" | "video"; status: string; version: number };
type AppointmentAction = "confirm" | "decline" | "complete";
type Filter = "attention" | "upcoming" | "history";
const terminalStatuses = ["completed", "cancelled", "declined", "no_show"];

function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "PT"; }
function statusTone(status: string): "neutral" | "success" | "warning" | "danger" {
  if (["completed", "confirmed"].includes(status)) return "success";
  if (status === "pending") return "warning";
  if (terminalStatuses.includes(status)) return "danger";
  return "neutral";
}

export default function ProviderConsole() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const label = (value: string) => reyatiLabel(value, lang);
  const dateTime = (value: string) => reyatiDate(value, lang, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const time = (value: string) => reyatiDate(value, lang, { hour: "numeric", minute: "2-digit" });
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("attention");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<AppointmentAction | null>(null);
  const [error, setError] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [referenceTime] = useState(() => Date.now());

  const loadAppointments = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError(""); setScheduleError(""); setAccessDenied(false); setSelectedId(null); setConfirmDecline(false);
    try {
      const response = await fetch("/api/provider/appointments", { cache: "no-store", signal });
      if (signal?.aborted) return;
      if (response.status === 401) {
        setAppointments([]); setScheduleError(ar ? "يلزم تسجيل الدخول لعرض الجدول." : "Sign in to view your schedule.");
        window.location.assign("/sign-in?redirect_url=%2Fprovider"); return;
      }
      if (response.status === 403) {
        setAppointments([]); setAccessDenied(true);
        setScheduleError(ar ? "يتطلب عرض الجدول ملف مقدم رعاية موثّقاً وعضوية نشطة في المؤسسة." : "Your schedule requires a verified provider profile and active organization membership."); return;
      }
      const payload = await response.json().catch(() => null) as { appointments?: Appointment[] } | null;
      if (signal?.aborted) return;
      if (!response.ok || !Array.isArray(payload?.appointments)) throw new Error("Unable to load schedule");
      setAppointments(payload.appointments);
    } catch (caught) {
      if (signal?.aborted || (caught instanceof DOMException && caught.name === "AbortError")) return;
      setAppointments([]); setScheduleError(ar ? "تعذر تحميل جدولك. أعد المحاولة." : "Your schedule could not be loaded. Try again to see the latest appointments.");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [ar]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void loadAppointments(controller.signal); });
    return () => controller.abort();
  }, [loadAppointments]);

  const scheduleReady = !loading && !scheduleError;
  const selected = scheduleReady ? appointments.find((item) => item.id === selectedId) || null : null;
  const visible = useMemo(() => appointments.filter((item) => {
    if (filter === "attention") return item.status === "pending";
    if (filter === "upcoming") return !terminalStatuses.includes(item.status) && new Date(item.scheduledEnd).valueOf() > referenceTime;
    return terminalStatuses.includes(item.status) || new Date(item.scheduledEnd).valueOf() <= referenceTime;
  }), [appointments, filter, referenceTime]);
  const counts = {
    attention: appointments.filter((item) => item.status === "pending").length,
    confirmed: appointments.filter((item) => item.status === "confirmed").length,
    completed: appointments.filter((item) => item.status === "completed").length,
  };
  const quickLaunch = [
    { href: "/provider/services", en: "Manage availability", ar: "إدارة التوفر", detailEn: "Update services and slots", detailAr: "حدّث الخدمات والمواعيد" },
    { href: "/provider/messages", en: "Follow-up messages", ar: "رسائل المتابعة", detailEn: "Reply inside Qivaya", detailAr: "أجب داخل كيفايا" },
    { href: "/provider/patients", en: "Patient directory", ar: "دليل المرضى", detailEn: "Open your current caseload", detailAr: "افتح قائمة المرضى الحالية" },
    { href: "/provider/insights", en: "Insights", ar: "الإحصاءات", detailEn: "Review appointment aggregates", detailAr: "راجع إجماليات المواعيد" },
  ];

  async function updateAppointment(action: AppointmentAction) {
    if (!selected) return;
    setSaving(action); setError("");
    try {
      const response = await fetch("/api/provider/appointments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appointmentId: selected.id, version: selected.version, action }) });
      if (response.status === 401) {
        setAppointments([]); setSelectedId(null); setConfirmDecline(false); setScheduleError(ar ? "يلزم تسجيل الدخول لعرض الجدول." : "Sign in to view your schedule.");
        window.location.assign("/sign-in?redirect_url=%2Fprovider"); return;
      }
      if (response.status === 403) {
        setAppointments([]); setSelectedId(null); setConfirmDecline(false); setAccessDenied(true);
        setScheduleError(ar ? "لم يعد حسابك يملك صلاحية إدارة هذا الجدول." : "Your account no longer has permission to manage this schedule."); return;
      }
      const payload = await response.json().catch(() => ({})) as { appointment?: { status: string; version: number }; message?: string };
      if (!response.ok || !payload.appointment) throw new Error(ar ? "تعذر تحديث الموعد." : payload.message || "The appointment could not be updated.");
      setAppointments((items) => items.map((item) => item.id === selected.id ? { ...item, ...payload.appointment } : item));
      setNotice(ar ? `تم تحديث الموعد إلى ${label(payload.appointment.status)} وإخطار المريض.` : `Appointment ${payload.appointment.status}. The patient has been notified.`);
      setConfirmDecline(false); setSelectedId(null);
    } catch (caught) { setError(ar ? "تعذر تحديث الموعد." : caught instanceof Error ? caught.message : "The appointment could not be updated."); }
    finally { setSaving(null); }
  }

  return <main className={styles.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace><div className={styles.stack}>
      <PageHeading eyebrow={ar ? "عمليات المواعيد" : "Appointment operations"} title={ar ? "جدولك السريري" : "Your clinical schedule"} description={ar ? "راجع طلبات المرضى الحقيقية وانقل كل حجز عبر دورة حياة قابلة للتدقيق." : "Review real patient requests and move each booking through an auditable lifecycle."} actions={<ActionLink variant="primary" icon="calendar" href="/provider/services">{ar ? "إدارة التوفر" : "Manage availability"}</ActionLink>} />
      <section className={styles.linkGrid} aria-label={ar ? "إجراءات سريعة" : "Quick actions"}>{quickLaunch.map((item) => <a className={styles.linkCard} key={item.href} href={item.href}><span className={styles.linkIcon}><Icon name={navigationIcon(item.href)}/></span><div><b>{ar ? item.ar : item.en}</b><small>{ar ? item.detailAr : item.detailEn}</small></div><Icon className={styles.linkArrow} name="arrow"/></a>)}</section>
      {scheduleReady && <section className={styles.statGrid} aria-label={ar ? "ملخص الجدول" : "Schedule summary"}>
        <article className={styles.statCard}><span className={styles.statIcon}><Icon name="info"/></span><div><b>{reyatiNumber(counts.attention, lang)}</b><p>{ar ? "تحتاج قراراً" : "Needs a decision"}</p><small>{ar ? "طلبات معلقة" : "Pending requests"}</small></div></article>
        <article className={styles.statCard}><span className={styles.statIcon}><Icon name="check"/></span><div><b>{reyatiNumber(counts.confirmed, lang)}</b><p>{ar ? "مؤكدة" : "Confirmed"}</p><small>{ar ? "زيارات مجدولة" : "Scheduled visits"}</small></div></article>
        <article className={styles.statCard}><span className={styles.statIcon}><Icon name="records"/></span><div><b>{reyatiNumber(counts.completed, lang)}</b><p>{ar ? "مكتملة" : "Completed"}</p><small>{ar ? "زيارات حديثة" : "Recent visits"}</small></div></article>
      </section>}
      {error && <div className={`${styles.feedback} ${styles.feedbackError}`} role="alert"><p>{error}</p><Action disabled={loading} onClick={() => void loadAppointments()}>{ar ? "حاول مرة أخرى" : "Try again"}</Action></div>}
      {notice && <div className={`${styles.feedback} ${styles.feedbackSuccess}`} role="status"><p>{notice}</p><Action variant="quiet" onClick={() => setNotice("")}>{ar ? "إخفاء" : "Dismiss"}</Action></div>}
      <Surface>
        <SectionHeading title={ar ? "المواعيد" : "Appointments"} description={ar ? "تظهر فقط الحجوزات الواقعة ضمن نطاق مقدم الرعاية المصرح لك." : "Only bookings inside your authorized provider scope are shown."} action={<Action variant="quiet" icon="refresh" disabled={loading} onClick={() => void loadAppointments()}>{ar ? "تحديث" : "Refresh"}</Action>} />
        {scheduleReady && <div className={styles.tabs}><div className={styles.tabList} role="tablist" aria-label={ar ? "فلاتر الجدول" : "Schedule filters"}>
          <button role="tab" aria-selected={filter === "attention"} className={`${styles.tab} ${filter === "attention" ? styles.tabActive : ""}`} onClick={() => setFilter("attention")}>{ar ? "تحتاج اهتماماً" : "Needs attention"}<span>{reyatiNumber(counts.attention, lang)}</span></button>
          <button role="tab" aria-selected={filter === "upcoming"} className={`${styles.tab} ${filter === "upcoming" ? styles.tabActive : ""}`} onClick={() => setFilter("upcoming")}>{ar ? "القادمة" : "Upcoming"}</button>
          <button role="tab" aria-selected={filter === "history"} className={`${styles.tab} ${filter === "history" ? styles.tabActive : ""}`} onClick={() => setFilter("history")}>{ar ? "السجل الحديث" : "Recent history"}</button>
        </div></div>}
        {loading ? <div className={styles.emptyWrap}><EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل جدولك" : "Loading your schedule"} description={ar ? "جارٍ التحقق من أحدث حالة للمواعيد." : "Checking the latest appointment state."}/></div>
          : scheduleError ? <div className={styles.emptyWrap} role="alert"><EmptyState icon="info" title={accessDenied ? (ar ? "يلزم إكمال إعداد مقدم الرعاية" : "Provider setup required") : (ar ? "تعذر تحميل الجدول" : "Schedule unavailable")} description={scheduleError}>{accessDenied ? <ActionLink variant="primary" href="/provider/services">{ar ? "مراجعة إعداد مقدم الرعاية" : "Review provider setup"}</ActionLink> : <Action onClick={() => void loadAppointments()}>{ar ? "حاول مرة أخرى" : "Try again"}</Action>}</EmptyState></div>
          : visible.length === 0 ? <div className={styles.emptyWrap}><EmptyState icon="check" title={filter === "attention" ? (ar ? "لا شيء يحتاج قراراً" : "Nothing needs a decision") : (ar ? "لا توجد مواعيد هنا بعد" : "No appointments here yet")} description={filter === "attention" ? (ar ? "ستظهر طلبات الحجز الجديدة هنا." : "New booking requests will appear here.") : (ar ? "جرّب عامل تصفية آخر للجدول." : "Try another schedule filter.")}/></div>
          : <div className={styles.list}>{visible.map((item) => <button key={item.id} className={styles.row} aria-current={selectedId === item.id} onClick={() => setSelectedId(item.id)}><time className={styles.rowMeta}>{time(item.scheduledStart)}</time><span className={styles.person}><span className={styles.avatar}>{initials(item.patientName)}</span><span className={styles.rowCopy}><b>{item.patientName}</b><small>{dateTime(item.scheduledStart)} · {label(item.mode)}</small></span></span><span data-row-status><StatusBadge tone={statusTone(item.status)}>{label(item.status)}</StatusBadge></span><Icon className={styles.linkArrow} name="chevron"/></button>)}</div>}
      </Surface>
    </div></Workspace>
    {selected && <ModalLayer aria-label={ar ? "تفاصيل الموعد" : "Appointment details"}><section className={`${styles.drawer} modal`}><button className="modal-close" onClick={() => { setConfirmDecline(false); setSelectedId(null); }} aria-label={ar ? "إغلاق" : "Close"}>×</button><p className={styles.drawerEyebrow}>{ar ? "تفاصيل الموعد" : "Appointment detail"}</p><h2>{dateTime(selected.scheduledStart)}</h2><div className={styles.drawerPerson}><span className={styles.avatar}>{initials(selected.patientName)}</span><div><b>{selected.patientName}</b><small>{ar ? "حجز مملوك لحساب المريض" : "Account-owned patient booking"}</small></div></div><dl className={styles.details}><div><dt>{ar ? "الحالة" : "Status"}</dt><dd><StatusBadge tone={statusTone(selected.status)}>{label(selected.status)}</StatusBadge></dd></div><div><dt>{ar ? "نوع الزيارة" : "Visit mode"}</dt><dd>{label(selected.mode)}</dd></div><div><dt>{ar ? "ينتهي" : "Ends"}</dt><dd>{time(selected.scheduledEnd)}</dd></div><div><dt>{ar ? "المرجع" : "Reference"}</dt><dd>{selected.id}</dd></div></dl><div className={styles.policy}><b>{ar ? "تحكم آمن في دورة الحياة" : "Safe lifecycle control"}</b>{ar ? "يتحقق كل إجراء من إصدار الحجز الحالي وملكية مقدم الرعاية قبل الحفظ." : "Every action checks the booking version and provider ownership before saving."}</div><div className={styles.drawerActions}>{selected.status === "pending" && <><Action variant="primary" disabled={saving !== null} onClick={() => void updateAppointment("confirm")}>{saving === "confirm" ? (ar ? "جارٍ التأكيد…" : "Confirming…") : (ar ? "تأكيد الطلب" : "Confirm request")}</Action><Action variant="quiet" disabled={saving !== null} onClick={() => setConfirmDecline(true)}>{ar ? "رفض" : "Decline"}</Action></>}{selected.status === "confirmed" && new Date(selected.scheduledStart).valueOf() <= referenceTime && <ActionLink variant="primary" href={`/provider/encounter?appointmentId=${encodeURIComponent(selected.id)}`}>{ar ? "فتح الزيارة" : "Open encounter"}</ActionLink>}{selected.status === "confirmed" && new Date(selected.scheduledStart).valueOf() > referenceTime && <p className={styles.policy}>{ar ? "تصبح مساحة الزيارة متاحة عند بدء الموعد المجدول." : "The encounter workspace becomes available once the scheduled visit begins."}</p>}</div></section></ModalLayer>}
    <ConfirmActionDialog locale={lang} open={Boolean(selected && confirmDecline)} title={ar ? `رفض طلب ${selected?.patientName ?? "هذا المريض"}؟` : `Decline ${selected?.patientName ?? "this patient"}’s request?`} description={ar ? "سيُغلق طلب الموعد ويُخطر المريض فوراً." : "The appointment request will be closed and the patient will be notified immediately."} consequence={ar ? "لا يمكن إعادته إلى حالة الانتظار. يجب تقديم طلب جديد." : "This cannot be changed back to pending. The patient must make a new booking request."} confirmLabel={ar ? "رفض الطلب" : "Decline request"} busyLabel={ar ? "جارٍ الرفض…" : "Declining…"} busy={saving === "decline"} onCancel={() => setConfirmDecline(false)} onConfirm={() => void updateAppointment("decline")}/>
  </main>;
}
