"use client";

import ModalLayer from "@/app/ui/ModalLayer";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Workspace, PageHeading, ActionLink, Action, EmptyState, InlineNote, SectionHeading, StatusBadge, Surface } from "@/app/ui/Workspace";
import Icon from "@/app/ui/Icon";
import ui from "@/app/ui/operations.module.css";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";

type VisitRecord = {
  appointmentId: string;
  providerName: string;
  specialty: string;
  facilityName: string | null;
  scheduledStart: string;
  scheduledEnd: string;
  mode: string;
  patientInstructions: string;
  noteVersion: number;
  finalizedAt: string;
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "PR";
}

function formatDate(value: string, lang: "en" | "ar") {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-QA" : "en-QA", { timeZone: "Asia/Qatar", dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

export default function Wallet() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [selected, setSelected] = useState<VisitRecord | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [delegated, setDelegated] = useState(false);

  const loadRecords = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError("");
    const subjectUserId = new URLSearchParams(window.location.search).get("subjectUserId");
    const endpoint = subjectUserId ? `/api/patient/records?subjectUserId=${encodeURIComponent(subjectUserId)}` : "/api/patient/records";
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal });
      const payload = await response.json().catch(() => ({})) as { records?: VisitRecord[]; delegated?: boolean; error?: string };
      if (response.status === 401) {
        const returnTo = `/wallet${window.location.search}`;
        window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(returnTo)}`);
        return;
      }
      if (!response.ok) throw new Error(payload.error || "Health records are temporarily unavailable.");
      const nextRecords = payload.records || [];
      setRecords(nextRecords); setDelegated(payload.delegated === true);
      const appointmentId = new URLSearchParams(window.location.search).get("appointmentId");
      if (appointmentId) setSelected(nextRecords.find((item) => item.appointmentId === appointmentId) || null);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setError(caught instanceof Error ? caught.message : "Health records are temporarily unavailable.");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void loadRecords(controller.signal); });
    return () => controller.abort();
  }, [loadRecords]);

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return records;
    return records.filter((record) => `${record.providerName} ${record.specialty} ${record.facilityName || ""}`.toLowerCase().includes(normalized));
  }, [query, records]);

  return <main className={ui.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace><div className={ui.stack}>
      <PageHeading eyebrow={ar ? "رحلتك الصحية" : "Your health, connected"} title={ar ? "سجلاتي الصحية" : "My health records"} description={ar ? "راجع زياراتك النهائية وتعليمات مقدمي الرعاية في مكان واحد." : "Review completed visits and instructions from your care providers, all in one place."} actions={<><ActionLink href="/documents" icon="records">{ar ? "المستندات" : "Documents"}</ActionLink><ActionLink variant="quiet" href="/medication-reminders">{ar ? "تذكيرات الدواء" : "Medication reminders"}</ActionLink></>} />
      {delegated && <div className={ui.note}><span className={ui.noteIcon}><Icon name="users" /></span><div><b>{ar ? "وصول رعاية مفوض" : "Delegated care access"}</b><p>{ar ? "أنت تعرض السجلات من خلال علاقة رعاية نشطة ومحددة. هذا الوصول قابل للإلغاء ومدقق." : "You are viewing records through an active, scoped care relationship. This access is revocable and audited."}</p></div></div>}
      <Surface>
        <SectionHeading title={ar ? "سجلات الزيارات" : "Visit records"} description={loading ? (ar ? "جارٍ التحميل…" : "Loading…") : `${records.length.toLocaleString(ar ? "ar-QA" : "en-QA")} ${ar ? "سجل" : records.length === 1 ? "record" : "records"}`} />
        <div className={ui.toolbar}><label className={ui.searchField}><Icon name="search" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={ar ? "البحث في السجلات" : "Search records"} placeholder={ar ? "ابحث عن مقدم رعاية أو تخصص" : "Search provider or specialty"}/></label></div>
        {error && <div className={`${ui.feedback} ${ui.feedbackError}`}><p>{error}</p><Action onClick={() => void loadRecords()}>{ar ? "حاول مرة أخرى" : "Try again"}</Action></div>}
        {loading ? <EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل سجلاتك" : "Loading your records…"} />
          : error ? <EmptyState icon="info" title={ar ? "السجلات الصحية غير متاحة" : "Health records unavailable"} description={ar ? "تعذر تأكيد أحدث السجلات. حاول مرة أخرى." : "Your latest records could not be confirmed. Please try again."} />
          : visible.length === 0 ? <EmptyState icon="records" title={query ? (ar ? "لا توجد سجلات مطابقة" : "No matching records") : (ar ? "لا توجد سجلات زيارة نهائية بعد" : "Your visit records will live here")} description={query ? (ar ? "جرّب مقدم رعاية أو تخصصاً آخر." : "Try a different provider or specialty.") : (ar ? "سيظهر السجل بعد أن ينهي مقدم الرعاية لقاءً مؤهلاً." : "After your provider finalizes a visit, you’ll find the record and any shared instructions here.")}><ActionLink href="/appointments">{ar ? "مراجعة المواعيد" : "Review appointments"}</ActionLink></EmptyState>
          : <div className={ui.list}>{visible.map((record) => <button className={ui.row} key={record.appointmentId} onClick={() => setSelected(record)}><span className={ui.dateBlock}><b>{new Date(record.scheduledStart).toLocaleDateString(ar ? "ar-QA" : "en-QA", { day: "2-digit" })}</b><span>{new Date(record.scheduledStart).toLocaleDateString(ar ? "ar-QA" : "en-QA", { month: "short" })}</span></span><span className={ui.person}><span className={ui.avatar}>{initials(record.providerName)}</span><span><b>{record.providerName}</b><small>{record.specialty} · {record.facilityName || (record.mode === "video" ? (ar ? "استشارة فيديو" : "Video consultation") : (ar ? "المنشأة غير مسجلة" : "Facility not recorded"))}</small></span></span><span className={ui.rowMeta}>{ar ? "أُنهي" : "Finalized"} {formatDate(record.finalizedAt, lang)}</span><StatusBadge tone="success">{ar ? "نهائي" : `Final · v${record.noteVersion}`}</StatusBadge></button>)}</div>}
      </Surface>
      <InlineNote><p>{ar ? "سجلاتك خاصة بحسابك المسجّل." : "Your records are private to your signed-in account."}</p><details><summary>{ar ? "ما الذي يظهر هنا" : "What’s included"}</summary><p>{ar ? "يتضمن هذا العرض هوية مقدم الرعاية ومصدر الزيارة وتعليمات المريض المعتمدة. لا تظهر الملاحظات السريرية الداخلية هنا." : "This view includes provider identity, visit provenance, and approved patient instructions. Internal clinical notes are not exposed here."}</p></details></InlineNote>
    </div></Workspace>
    {selected && <ModalLayer onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><aside className={ui.drawer}><Action aria-label={ar ? "إغلاق" : "Close"} onClick={() => setSelected(null)}>{ar ? "إغلاق" : "Close"}</Action><p className={ui.drawerEyebrow}>{ar ? "سجل زيارة نهائي" : "Finalized visit record"}</p><h2>{formatDate(selected.scheduledStart, lang)}</h2><div className={ui.note}><span className={ui.noteIcon}><Icon name="check" /></span><div><b>{ar ? "سجل صادر من مقدم الرعاية" : "Provider-issued record"}</b><p>{ar ? "أنهى السجل مقدم الرعاية المسؤول عن هذا الموعد وتم تسليمه إلى حسابك." : "Finalized by the provider responsible for this appointment and delivered to your account."}</p></div></div><dl className={ui.details}><div><dt>{ar ? "مقدم الرعاية" : "Provider"}</dt><dd>{selected.providerName}</dd></div><div><dt>{ar ? "التخصص" : "Specialty"}</dt><dd>{selected.specialty}</dd></div><div><dt>{ar ? "المنشأة" : "Facility"}</dt><dd>{selected.facilityName || (ar ? "غير مسجل" : "Not recorded")}</dd></div><div><dt>{ar ? "نوع الزيارة" : "Visit mode"}</dt><dd>{selected.mode.replaceAll("_", " ")}</dd></div><div><dt>{ar ? "مرجع الموعد" : "Appointment reference"}</dt><dd>{selected.appointmentId}</dd></div></dl><div className={ui.policy}><b>{ar ? "تعليمات مقدم الرعاية" : "Instructions from your provider"}</b>{selected.patientInstructions || (ar ? "لم يتضمن هذا السجل تعليمات للمريض." : "No patient instructions were included in this record.")}</div><div className={ui.drawerActions}><ActionLink href="/support" variant="primary">{ar ? "الحصول على الدعم" : "Get support"}</ActionLink></div></aside></ModalLayer>}
  </main>;
}
