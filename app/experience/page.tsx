"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { InlineNote, PageHeading, Workspace, WorkspaceState } from "@/app/ui/Workspace";
import { reyatiDate } from "@/lib/reyati-i18n";
type Opportunity = {
    appointmentId: string;
    providerName: string;
    scheduledStart: string;
    appointmentStatus: string;
    surveyType: "pre_visit" | "post_visit";
    availableTags: string[];
};
type Survey = {
    id: string;
    appointmentId: string;
    surveyType: string;
    overallRating: number;
    tags: string[];
    status: string;
    version: number;
    createdAt: string;
};
type Data = {
    opportunities: Opportunity[];
    surveys: Survey[];
    consentVersion: string;
    boundary: string;
};
async function api(init?: RequestInit) { const r = await fetch("/api/experience", { cache: "no-store", credentials: "same-origin", ...init }), p = await r.json().catch(() => ({})) as {
    data?: unknown;
    message?: string;
    error?: string;
}; if (r.status === 401) {
    window.location.assign("/sign-in?redirect_url=/experience");
    throw new Error("Authentication required");
} if (!r.ok || p.data === undefined)
    throw new Error(p.message || p.error || "Experience feedback is unavailable"); return p.data; }
const labels: Record<string, [
    string,
    string
]> = { easy_booking: ["Easy booking", "حجز سهل"], clear_preparation: ["Clear preparation", "تحضير واضح"], accessible: ["Accessible experience", "تجربة ميسّرة"], needs_clearer_instructions: ["Instructions could be clearer", "التعليمات تحتاج توضيحاً"], scheduling_issue: ["Scheduling issue", "مشكلة في الجدولة"], listened_to: ["I felt listened to", "شعرت بالاستماع إليّ"], respectful: ["Respectful care", "رعاية باحترام"], clear_next_steps: ["Clear next steps", "خطوات تالية واضحة"], smooth_visit: ["Smooth visit", "زيارة سلسة"], needs_follow_up_clarity: ["Follow-up could be clearer", "المتابعة تحتاج توضيحاً"] };
export default function Experience() { const { lang } = useReyatiLocale(), ar = lang === "ar", [data, setData] = useState<Data | null>(null), [selected, setSelected] = useState(""), [ratings, setRatings] = useState([5, 5, 5, 5, 5]), [tags, setTags] = useState<string[]>([]), [consent, setConsent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState(""); const load = useCallback(async () => { try {
    const next = await api() as Data;
    setData(next);
    setSelected(current => current || `${next.opportunities[0]?.appointmentId || ""}:${next.opportunities[0]?.surveyType || ""}`);
}
catch (c) {
    setError(c instanceof Error ? c.message : "Unable to load feedback");
} }, []); useEffect(() => { queueMicrotask(() => void load()); }, [load]); const opportunity = useMemo(() => data?.opportunities.find(item => `${item.appointmentId}:${item.surveyType}` === selected) || null, [data, selected]); async function submit() { if (!opportunity)
    return; setBusy(true); setError(""); try {
    await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit", appointmentId: opportunity.appointmentId, surveyType: opportunity.surveyType, overallRating: ratings[0], accessRating: ratings[1], communicationRating: ratings[2], respectRating: ratings[3], clarityRating: ratings[4], tags, locale: lang, consentAcknowledged: consent, consentVersion: data?.consentVersion }) });
    setNotice(ar ? "شكراً. تم حفظ ملاحظاتك بأمان." : "Thank you. Your feedback was saved securely.");
    setSelected("");
    setTags([]);
    setConsent(false);
    await load();
}
catch (c) {
    setError(c instanceof Error ? c.message : "Unable to submit feedback");
}
finally {
    setBusy(false);
} } async function withdraw(item: Survey) { setBusy(true); setError(""); try {
    await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "withdraw", surveyId: item.id, version: item.version }) });
    setNotice(ar ? "تم سحب ملاحظاتك واستبعادها من النتائج." : "Your feedback was withdrawn and excluded from insights.");
    await load();
}
catch (c) {
    setError(c instanceof Error ? c.message : "Unable to withdraw feedback");
}
finally {
    setBusy(false);
} } const questions = opportunity?.surveyType === "post_visit" ? [["Overall experience", "التجربة العامة"], ["Ease of access", "سهولة الوصول"], ["Communication", "التواصل"], ["Respect", "الاحترام"], ["Clarity of next steps", "وضوح الخطوات التالية"]] : [["Overall preparation", "التحضير العام"], ["Ease of booking", "سهولة الحجز"], ["Information provided", "المعلومات المقدمة"], ["Respect for your time", "احترام وقتك"], ["Clarity before the visit", "وضوح ما قبل الزيارة"]]; return <main className="experience-shell" dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace><PageHeading eyebrow={ar ? "صوتك مهم" : "Your experience"} title={ar ? "ملاحظات بسيطة. تحسين ذو معنى." : "Simple feedback. Meaningful improvement."} description={ar ? "شارك ملاحظات منظمة عن الوصول والتواصل والوضوح، دون إدخال معلومات طبية." : "Share structured feedback about access, communication, and clarity—without entering medical information."} />
        <InlineNote icon="shield"><div><b>{ar ? "مصمم للخصوصية" : "Private by design"}</b><p>{ar ? "يرى مقدمو الرعاية نتائج مجمعة فقط بعد بلوغ الحد الأدنى للخصوصية." : "Providers only see aggregate results after the privacy minimum is reached."}</p></div></InlineNote>
        {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ تحميل فرص الملاحظات" : "Loading feedback opportunities"} />}<section className="experience-content">{error && <div className="experience-alert error">{error}</div>}{notice && <div className="experience-alert success">{notice}</div>}<div className="experience-grid"><aside className="experience-opportunities"><div><p>{ar ? "متاح الآن" : "AVAILABLE NOW"}</p><b>{data?.opportunities.length ?? 0}</b></div>{data?.opportunities.map(item => <button key={`${item.appointmentId}:${item.surveyType}`} className={`${item.appointmentId}:${item.surveyType}` === selected ? "selected" : ""} onClick={() => { setSelected(`${item.appointmentId}:${item.surveyType}`); setTags([]); setConsent(false); }}><span>{item.surveyType === "post_visit" ? "✓" : "○"}</span><div><b>{item.providerName}</b><small>{item.surveyType === "post_visit" ? (ar ? "بعد الزيارة" : "After your visit") : (ar ? "قبل الزيارة" : "Before your visit")} · {reyatiDate(item.scheduledStart, lang, { dateStyle: "medium" })}</small></div></button>)}{data && !data.opportunities.length && <article className="experience-empty"><span>✓</span><b>{ar ? "لا توجد ملاحظات مطلوبة" : "You’re all caught up"}</b><p>{ar ? "ستظهر الفرص الجديدة هنا." : "New feedback opportunities will appear here."}</p></article>}</aside><section className="experience-form">{opportunity ? <><div className="experience-form-head"><p>{opportunity.surveyType === "post_visit" ? "POST-VISIT EXPERIENCE" : "PRE-VISIT EXPERIENCE"}</p><h2>{opportunity.providerName}</h2><span>{reyatiDate(opportunity.scheduledStart, lang, { dateStyle: "full" })}</span></div><div className="experience-ratings">{questions.map(([en, arabic], index) => <div key={en}><b>{ar ? arabic : en}</b><span>{[1, 2, 3, 4, 5].map(value => <button type="button" aria-label={`${en}: ${value} of 5`} className={ratings[index] === value ? "active" : ""} key={value} onClick={() => setRatings(current => current.map((item, i) => i === index ? value : item))}>{value}</button>)}</span></div>)}</div><div className="experience-tags"><b>{ar ? "اختر حتى ثلاث ملاحظات" : "Choose up to three highlights"}</b><div>{opportunity.availableTags.map(tag => <button type="button" className={tags.includes(tag) ? "active" : ""} key={tag} onClick={() => setTags(current => current.includes(tag) ? current.filter(item => item !== tag) : current.length < 3 ? [...current, tag] : current)}>{ar ? labels[tag]?.[1] : labels[tag]?.[0]}</button>)}</div></div><label className="experience-consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/><span>{ar ? "أوافق على استخدام هذه الملاحظات في نتائج مجمعة لتحسين الجودة. لن أكتب معلومات طبية، ويمكنني سحب الرد لاحقاً." : "I agree that this feedback may be used in aggregate quality insights. I have not entered medical information and can withdraw my response later."}</span></label><button className="experience-submit" disabled={busy || !consent} onClick={() => void submit()}>{busy ? (ar ? "جارٍ الحفظ…" : "Saving…") : (ar ? "إرسال الملاحظات" : "Submit feedback")}</button></> : <div className="experience-empty large"><span>◎</span><b>{ar ? "اختر تجربة" : "Choose an experience"}</b><p>{ar ? "حدد موعداً متاحاً للبدء." : "Select an available appointment to begin."}</p></div>}</section></div><section className="experience-history"><div><h2>{ar ? "ملاحظاتي السابقة" : "My feedback history"}</h2><span>{ar ? "يمكن سحب الردود المرسلة" : "Submitted responses can be withdrawn"}</span></div>{data?.surveys.map(item => <article key={item.id}><span>{item.overallRating}<small>/5</small></span><div><b>{item.surveyType === "post_visit" ? (ar ? "تجربة ما بعد الزيارة" : "Post-visit experience") : (ar ? "تجربة ما قبل الزيارة" : "Pre-visit experience")}</b><small>{reyatiDate(item.createdAt, lang, { dateStyle: "medium" })} · {item.status}</small></div>{item.status === "submitted" && <button disabled={busy} onClick={() => void withdraw(item)}>{ar ? "سحب" : "Withdraw"}</button>}</article>)}</section><div className="experience-boundary"><b>{ar ? "ليست قناة رعاية" : "Not a care channel"}</b><span>{ar ? "للمساعدة الطبية استخدم موعدك أو رسائل المتابعة. في الطوارئ اتصل بـ 999." : data?.boundary}</span></div></section></Workspace></main>; }
