"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { InlineNote, PageHeading, Workspace, WorkspaceState } from "@/app/ui/Workspace";
import { reyatiDate } from "@/lib/reyati-i18n";
type Candidate = {
    id: string;
    name: string;
    specialty: string;
    yearsExperience: number | null;
};
type Referral = {
    id: string;
    requestedSpecialty: string;
    reasonSummary: string;
    status: string;
    referringProviderName: string;
    receivingProviderId: string | null;
    receivingProviderName: string | null;
    patientConsentedAt: string | null;
    expiresAt: string;
    version: number;
    createdAt: string;
    candidates: Candidate[];
};
type Data = {
    referrals: Referral[];
    consentVersion: string;
    boundary: string;
    runtime: {
        externalDelivery: boolean;
        automatedRouting: boolean;
        clinicalRecordTransfer: boolean;
        automaticBooking: boolean;
    };
};
async function api(init?: RequestInit) { const response = await fetch("/api/referrals", { cache: "no-store", credentials: "same-origin", ...init }); const payload = await response.json().catch(() => ({})) as {
    data?: unknown;
    message?: string;
    error?: string;
}; if (response.status === 401) {
    window.location.assign("/sign-in?redirect_url=/referrals");
    throw new Error("Authentication required");
} if (!response.ok || payload.data === undefined)
    throw new Error(payload.message || payload.error || "Referrals are unavailable"); return payload.data; }
export default function Referrals() {
    const { lang } = useReyatiLocale(), ar = lang === "ar", [data, setData] = useState<Data | null>(null), [selectedId, setSelectedId] = useState(""), [providerId, setProviderId] = useState(""), [consent, setConsent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
    const load = useCallback(async () => { try {
        const next = await api() as Data;
        setData(next);
        setSelectedId(current => current || next.referrals[0]?.id || "");
    }
    catch (caught) {
        setError(caught instanceof Error ? caught.message : "Unable to load referrals");
    } }, []);
    useEffect(() => { queueMicrotask(() => void load()); }, [load]);
    const selected = useMemo(() => data?.referrals.find(item => item.id === selectedId) || null, [data, selectedId]);
    async function act(action: string) { if (!selected)
        return; setBusy(true); setError(""); setNotice(""); try {
        await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, referralId: selected.id, version: selected.version, receivingProviderId: providerId, consentAcknowledged: consent, consentVersion: data?.consentVersion }) });
        setNotice(action === "withdraw" ? (ar ? "تم سحب الإحالة." : "Referral withdrawn.") : (ar ? "تم إرسال اختيارك بأمان." : "Your choice was sent securely."));
        setProviderId("");
        setConsent(false);
        await load();
    }
    catch (caught) {
        setError(caught instanceof Error ? caught.message : "Unable to update referral");
    }
    finally {
        setBusy(false);
    } }
    return <main className="referral-shell specialist-patient-shell referrals-experience" dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace><PageHeading eyebrow={ar ? "اختيارك جزء من الرعاية" : "Your choice is part of care"} title={ar ? "إحالة واضحة، بدون حجز مفاجئ" : "A clear referral. No surprise booking."} description={ar ? "راجع سبب الإحالة، واختر مقدم رعاية موثّقاً، وامنح موافقتك قبل إرسال الطلب." : "Review the referral reason, choose a matching verified provider, and consent before the request is sent."} />
        <InlineNote icon="info"><div><b>{ar ? "الإحالات ليست للطوارئ" : "Referrals are not for emergencies"}</b><p>{ar ? "لا تنتظر معالجة الإحالة في حالة طارئة. اتصل بـ 999." : "Do not wait for a referral during an emergency. Call 999."}</p></div></InlineNote>
        {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ تحميل الإحالات" : "Loading referrals"} />}<section className="referral-workspace">{error && <div className="referral-alert error">{error}</div>}{notice && <div className="referral-alert success">{notice}</div>}<aside className="referral-list"><div><p>{ar ? "إحالاتي" : "MY REFERRALS"}</p><b>{data?.referrals.length ?? 0}</b></div>{data?.referrals.map(item => <button key={item.id} className={item.id === selectedId ? "selected" : ""} onClick={() => { setSelectedId(item.id); setProviderId(""); setConsent(false); }}><span>↗</span><div><b>{item.requestedSpecialty}</b><small>{item.referringProviderName}</small></div><i>{item.status}</i></button>)}{data && !data.referrals.length && <div className="referral-empty"><b>{ar ? "لا توجد إحالات" : "No referrals yet"}</b><p>{ar ? "ستظهر الإحالات التي ينشئها مقدم رعايتك هنا." : "Referrals created by your provider will appear here."}</p></div>}</aside><section className="referral-panel">{selected ? <><div className="referral-panel-head"><div><p>{ar ? "إحالة رعاية عادية" : "STANDARD-CARE REFERRAL"}</p><h2>{selected.requestedSpecialty}</h2><span>{ar ? "من" : "From"} {selected.referringProviderName} · {reyatiDate(selected.createdAt, lang, { dateStyle: "medium" })}</span></div><i>{selected.status}</i></div><div className="referral-reason"><b>{ar ? "ملخص سبب الإحالة" : "Referral reason summary"}</b><p>{selected.reasonSummary}</p><small>{ar ? "ينتهي" : "Expires"} {reyatiDate(selected.expiresAt, lang, { dateStyle: "medium" })}</small></div>{["initiated", "declined"].includes(selected.status) ? <section className="referral-choice"><div><p>{ar ? "الخطوة التالية" : "NEXT STEP"}</p><h3>{ar ? "اختر مقدم الرعاية" : "Choose your provider"}</h3><span>{ar ? "لا يختار كيفايا مقدم الرعاية تلقائياً. تظهر فقط الملفات الموثقة والمنشورة والمطابقة للتخصص." : "Qivaya does not choose automatically. Only verified, published providers matching the requested specialty appear."}</span></div><div className="referral-candidates">{selected.candidates.map(candidate => <label key={candidate.id} className={providerId === candidate.id ? "selected" : ""}><input type="radio" name="provider" value={candidate.id} checked={providerId === candidate.id} onChange={() => setProviderId(candidate.id)}/><span>{candidate.name.split(" ").map(part => part[0]).slice(0, 2).join("")}</span><div><b>{candidate.name}</b><small>{candidate.specialty}{candidate.yearsExperience ? ` · ${candidate.yearsExperience} years` : ""}</small></div></label>)}{!selected.candidates.length && <div className="referral-empty"><b>{ar ? "لا يوجد مقدم مطابق حالياً" : "No matching provider yet"}</b><p>{ar ? "يمكنك العودة لاحقاً أو التواصل مع مقدم الإحالة." : "Return later or contact the referring provider."}</p></div>}</div>{selected.candidates.length > 0 && <><label className="referral-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/><span>{ar ? "أوافق على إرسال طلب الإحالة والحد الأدنى من معلومات الإحالة إلى مقدم الرعاية الذي اخترته. أفهم أن هذا لا يحجز موعداً ولا ينقل سجلي الطبي." : "I consent to send this referral request and its minimum referral information to my chosen provider. I understand this does not book an appointment or transfer my medical record."}</span></label><button disabled={busy || !providerId || !consent} onClick={() => void act("choose_provider")}>{ar ? "إرسال طلبي" : "Send my request"}</button></>}</section> : <section className="referral-progress"><div className={selected.patientConsentedAt ? "done" : ""}><span>1</span><b>{ar ? "موافقة المريض" : "Patient consent"}</b></div><div className={selected.receivingProviderId ? "done" : ""}><span>2</span><b>{ar ? "اختيار مقدم الرعاية" : "Provider selected"}</b></div><div className={selected.status === "accepted" ? "done" : ""}><span>3</span><b>{ar ? "رد مقدم الرعاية" : "Provider response"}</b></div><article><b>{selected.receivingProviderName || (ar ? "بانتظار الاختيار" : "Awaiting choice")}</b><p>{selected.status === "accepted" ? (ar ? "تم قبول الإحالة. احجز الموعد بشكل منفصل." : "Referral accepted. Book the appointment separately.") : selected.status === "provider_selected" ? (ar ? "بانتظار رد مقدم الرعاية." : "Waiting for the provider response.") : (ar ? "اكتملت حالة الإحالة." : "Referral lifecycle updated.")}</p>{selected.status === "accepted" && <a href="/providers">{ar ? "عرض الحجز" : "View booking options"}</a>}</article></section>}{["initiated", "provider_selected", "declined"].includes(selected.status) && <button className="referral-withdraw" disabled={busy} onClick={() => void act("withdraw")}>{ar ? "سحب الإحالة" : "Withdraw referral"}</button>}<div className="referral-boundary"><b>{ar ? "ما لا يحدث" : "What does not happen"}</b><span>{ar ? "لا حجز تلقائي، ولا إرسال خارجي، ولا توجيه سريري آلي، ولا نقل للسجل." : data?.boundary}</span></div></> : <div className="referral-empty"><b>{ar ? "اختر إحالة" : "Choose a referral"}</b></div>}</section></section></Workspace></main>;
}
