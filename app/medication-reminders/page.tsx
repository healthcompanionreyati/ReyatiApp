"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { InlineNote, PageHeading, Workspace, WorkspaceState } from "@/app/ui/Workspace";
import { ReminderDeliveryConsentCard } from "./ReminderDeliveryConsentCard";
type Event = {
    id: string;
    action: string;
    nextStatus: string;
    note: string;
};
type Plan = {
    id: string;
    medicationLabel: string;
    directionsLabel: string;
    sourceReference: string;
    verificationStatus: string;
    timezone: string;
    startDate: string;
    endDate: string | null;
    status: string;
    acknowledgementVersion: string;
    version: number;
    times: string[];
    events: Event[];
};
type Data = {
    deliveryEnabled: boolean;
    plans: Plan[];
};
async function api(init?: RequestInit) { const response = await fetch("/api/medication-reminders", { credentials: "same-origin", ...init }), payload = await response.json().catch(() => ({})) as {
    data?: unknown;
    message?: string;
    error?: string;
}; if (response.status === 401) {
    window.location.assign("/sign-in?redirect_url=/medication-reminders");
    throw new Error("Authentication required");
} if (!response.ok || payload.data === undefined)
    throw new Error(payload.message || payload.error || "Medication reminder workspace unavailable"); return payload.data; }
export default function MedicationRemindersPage() {
    const { lang } = useReyatiLocale(), ar = lang === "ar", [data, setData] = useState<Data | null>(null), [selectedId, setSelectedId] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
    const plan = useMemo(() => data?.plans.find(item => item.id === selectedId) ?? data?.plans[0], [data, selectedId]);
    const load = async () => { try {
        const next = await api() as Data;
        setData(next);
        setSelectedId(value => value || next.plans[0]?.id || "");
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "Unable to load");
    } };
    useEffect(() => { void load(); }, []);
    const submit = async (body: Record<string, unknown>, message: string) => { setBusy(true); setError(""); try {
        await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        setNotice(message);
        await load();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "Request failed");
    }
    finally {
        setBusy(false);
    } };
    const create = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget), times = String(form.get("times") ?? "").split(",").map(value => value.trim()).filter(Boolean); void submit({ operation: "create", medicationLabel: form.get("medicationLabel"), directionsLabel: form.get("directionsLabel"), startDate: form.get("startDate"), endDate: form.get("endDate") || undefined, times, sourceType: "patient_entered", acknowledgementAccepted: form.get("acknowledgementAccepted") === "on" }, ar ? "تم حفظ الخطة دون تشغيل الإرسال." : "Plan saved without enabling delivery."); };
    const transition = (action: "pause" | "resume" | "archive") => plan && void submit({ operation: "transition", planId: plan.id, version: plan.version, action }, ar ? "تم تحديث الخطة." : "Plan updated.");
    return <main className="wallet-shell health-hub-shell medication-reminders-experience" dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace><PageHeading eyebrow={ar ? "تخطيط يملكه المريض" : "Patient-owned planning"} title={ar ? "تذكيرات الدواء" : "Medication reminders"} description={ar ? "احفظ الأوقات التي اخترتها بنفسك. لا تتحقق كيفايا من الجرعة أو التعليمات، وإرسال التذكيرات غير مفعّل بعد." : "Save times you chose yourself. Qivaya does not verify dosage or directions, and reminder delivery is not active yet."} />
        <InlineNote icon="info"><div><b>{ar ? "استخدم تعليمات مقدم الرعاية أو الصيدلي فقط" : "Use only instructions from your clinician or pharmacist"}</b><p>{ar ? "الإدخال اليدوي فقط؛ لا تغيّر الدواء أو الجرعة أو التوقيت بناءً على هذه الصفحة." : "Manual entry only; never change medication, dose, or timing based on this page."}</p></div></InlineNote>
        {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ تحميل خطط التذكير" : "Loading reminder plans"} />}<section className="wallet-content">{error && <div className="lifecycle-alert error"><span>{error}</span><button onClick={() => setError("")}>×</button></div>}{notice && <div className="lifecycle-alert success"><span>✓ {notice}</span><button onClick={() => setNotice("")}>×</button></div>}{data && <section className="lifecycle-summary"><article><b>{data.deliveryEnabled ? "ACTIVE" : "GATED"}</b><span>{ar ? "إرسال التذكيرات" : "reminder delivery"}</span></article><div><b>{ar ? "الإدخال اليدوي فقط" : "Manual entry only"}</b><p>{ar ? "استيراد OCR والذكاء الاصطناعي معطّل. جميع الخطط غير متحققة." : "OCR and AI imports are disabled. Every plan is unverified."}</p></div></section>}<ReminderDeliveryConsentCard /><section className="lifecycle-grid"><div className="lifecycle-classes">{data?.plans.map(item => <button type="button" key={item.id} className={plan?.id === item.id ? "active" : ""} onClick={() => setSelectedId(item.id)}><span>{item.status === "configured" ? "◇" : item.status === "paused" ? "Ⅱ" : "×"}</span><div><b>{item.medicationLabel}</b><small>{item.times.join(" · ")} · {item.timezone}</small></div><i className={item.status === "configured" ? "approved" : "draft"}>{item.status}</i></button>)}{data?.plans.length === 0 && <p className="lifecycle-state">{ar ? "لا توجد خطط بعد." : "No plans yet."}</p>}</div><aside className="lifecycle-editor"><div className="lifecycle-editor-head"><p>{ar ? "خطة يدوية غير متحققة" : "UNVERIFIED MANUAL PLAN"}</p><h2>{plan?.medicationLabel ?? (ar ? "خطة تذكير جديدة" : "New reminder plan")}</h2><span>{ar ? "أداة تنظيم وليست وصفة أو نصيحة طبية." : "An organization tool—not a prescription or medical advice."}</span></div>{!plan ? <form onSubmit={create}><label>{ar ? "اسم الدواء" : "Medication label"}<input name="medicationLabel" minLength={2} maxLength={120} required/></label><label>{ar ? "التعليمات كما استلمتها" : "Directions exactly as received"}<textarea name="directionsLabel" minLength={2} maxLength={240} required/></label><div className="lifecycle-pair"><label>{ar ? "تاريخ البدء" : "Start date"}<input name="startDate" type="date" required/></label><label>{ar ? "تاريخ الانتهاء" : "End date · optional"}<input name="endDate" type="date"/></label></div><label>{ar ? "الأوقات مفصولة بفواصل" : "Times, comma separated"}<input name="times" defaultValue="08:00, 20:00" pattern="([01][0-9]|2[0-3]):[0-5][0-9](,\s*([01][0-9]|2[0-3]):[0-5][0-9]){0,5}" required/></label><label><input name="acknowledgementAccepted" type="checkbox" required/> {ar ? "أفهم أن كيفايا لا يتحقق من الدواء أو الجرعة أو التعليمات وأن الإرسال غير مفعّل." : "I understand Qivaya does not verify medication, dose, or directions, and delivery is not enabled."}</label><button disabled={busy}>{ar ? "حفظ الخطة" : "Save manual plan"}</button></form> : <><section className="lifecycle-checks"><article><span>!</span><div><b>{ar ? "حالة التحقق" : "Verification status"}</b><p>{plan.verificationStatus} · {plan.sourceReference}</p></div></article><article><span>◇</span><div><b>{ar ? "الأوقات المحلية" : "Local times"}</b><p>{plan.times.join(" · ")} · {plan.timezone}</p></div></article></section><dl><div><dt>{ar ? "التعليمات" : "Directions"}</dt><dd>{plan.directionsLabel}</dd></div><div><dt>{ar ? "الفترة" : "Date range"}</dt><dd>{plan.startDate} → {plan.endDate ?? (ar ? "دون نهاية" : "no end date")}</dd></div><div><dt>{ar ? "الإقرار" : "Acknowledgement"}</dt><dd>{plan.acknowledgementVersion}</dd></div></dl><div className="lifecycle-review">{plan.status === "configured" && <button disabled={busy} onClick={() => transition("pause")}>{ar ? "إيقاف مؤقت" : "Pause"}</button>}{plan.status === "paused" && <button disabled={busy} onClick={() => transition("resume")}>{ar ? "استئناف" : "Resume"}</button>}{plan.status !== "archived" && <button className="danger" disabled={busy} onClick={() => transition("archive")}>{ar ? "أرشفة" : "Archive"}</button>}</div><section className="lifecycle-timeline"><h3>{ar ? "سجل الخطة" : "Plan history"}</h3>{plan.events.map(event => <article key={event.id}><span>•</span><div><b>{event.action} · {event.nextStatus}</b><p>{event.note}</p></div></article>)}</section></>}</aside></section></section></Workspace></main>;
}
