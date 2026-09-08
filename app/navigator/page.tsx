"use client";
import { FormEvent, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { InlineNote, PageHeading, Workspace, WorkspaceState } from "@/app/ui/Workspace";
type Workspace = {
    consentVersion: string;
    rulesetVersion: string;
    clinicallyApproved: boolean;
    modelAssistanceEnabled: boolean;
    emergency: {
        number: string;
    };
    history: Result[];
};
type Result = {
    id: string;
    outcome: string;
    concernCategory: string;
    recommendedSpecialty: string | null;
    recommendedCareMode: string | null;
    rationaleCode: string;
    preparationQuestions: string[];
    status: string;
    decision: string | null;
    version: number;
    emergencyNumber?: string | null;
    providers?: {
        id: string;
        name: string;
        specialty: string;
        languages: string[];
    }[];
};
const categories = [["general", "General health concern", "مشكلة صحية عامة"], ["skin", "Skin", "الجلد"], ["muscle_joint", "Muscles or joints", "العضلات أو المفاصل"], ["womens_health", "Women’s health", "صحة المرأة"], ["child_health", "Child health", "صحة الطفل"], ["mental_wellbeing", "Mental wellbeing", "الصحة النفسية"], ["dental", "Dental", "الأسنان"], ["eye", "Eye", "العين"], ["ear_nose_throat", "Ear, nose or throat", "الأذن والأنف والحنجرة"], ["other", "I’m not sure", "لست متأكداً"]];
const flags = [["breathing_difficulty", "Severe difficulty breathing", "صعوبة شديدة في التنفس"], ["unconscious_or_confused", "Unconsciousness or sudden severe confusion", "فقدان الوعي أو ارتباك شديد مفاجئ"], ["stroke_signs", "Possible stroke signs, such as sudden face, arm or speech changes", "علامات محتملة للسكتة مثل تغير مفاجئ في الوجه أو الذراع أو الكلام"], ["uncontrolled_bleeding", "Bleeding that will not stop", "نزيف لا يتوقف"], ["serious_injury", "A serious injury or life-threatening situation", "إصابة خطيرة أو حالة تهدد الحياة"], ["immediate_harm_risk", "Immediate danger of harm to yourself or someone else", "خطر فوري لإيذاء نفسك أو شخص آخر"]];
const rationales: Record<string, [
    string,
    string
]> = { general_start: ["A general or family medicine visit is a broad starting point for a concern that does not clearly fit one area.", "طب الأسرة أو الطب العام نقطة بداية واسعة للمشكلة التي لا تنتمي بوضوح إلى مجال واحد."], skin_start: ["A dermatology starting point matches the concern area you selected.", "يتوافق تخصص الجلدية كنقطة بداية مع مجال المشكلة الذي اخترته."], muscle_joint_start: ["An orthopedics starting point matches a muscle or joint concern.", "يتوافق تخصص العظام كنقطة بداية مع مشكلة العضلات أو المفاصل."], womens_health_start: ["A women’s health starting point matches the concern area selected.", "تتوافق صحة المرأة كنقطة بداية مع مجال المشكلة المحدد."], child_health_start: ["A pediatric starting point matches care for a child.", "يتوافق طب الأطفال كنقطة بداية مع رعاية الطفل."], mental_wellbeing_start: ["A mental-health professional is a possible starting point for wellbeing support.", "قد يكون مختص الصحة النفسية نقطة بداية مناسبة لدعم الصحة النفسية."], dental_start: ["A dental starting point matches the concern area selected.", "يتوافق تخصص الأسنان كنقطة بداية مع المجال المحدد."], eye_start: ["An ophthalmology starting point matches an eye concern.", "يتوافق تخصص العيون كنقطة بداية مع مشكلة العين."], ent_start: ["An ear, nose and throat starting point matches the concern area selected.", "يتوافق تخصص الأنف والأذن والحنجرة كنقطة بداية مع المجال المحدد."], insufficient_information: ["The structured answers are not specific enough to suggest one care area. Qivaya support can help you find a starting point.", "الإجابات المنظمة غير كافية لاقتراح مجال رعاية واحد. يمكن لدعم كيفايا مساعدتك في اختيار نقطة بداية."], emergency_red_flag: ["One or more answers may describe an emergency. This guide stops here and does not assess whether you are safe.", "قد تصف إجابة واحدة أو أكثر حالة طارئة. يتوقف الدليل هنا ولا يقيّم ما إذا كنت آمناً."] };
const questionText: Record<string, [
    string,
    string
]> = { timeline_changes: ["Write down when the concern began and how it has changed.", "دوّن متى بدأت المشكلة وكيف تغيرت."], triggers_and_relief: ["Note what makes it better or worse.", "دوّن ما يجعلها أفضل أو أسوأ."], support_and_safety: ["Note the support you have and any safety concerns to discuss.", "دوّن الدعم المتاح وأي مخاوف تتعلق بالسلامة لمناقشتها."], medicines_allergies: ["Bring an accurate list of medicines and allergies.", "أحضر قائمة دقيقة بالأدوية والحساسيات."], questions_for_provider: ["Prepare the questions you want the provider to answer.", "حضّر الأسئلة التي تريد من مقدم الرعاية الإجابة عنها."] };
async function api(init?: RequestInit) { const response = await fetch("/api/navigator", { credentials: "same-origin", ...init }); const payload = await response.json().catch(() => ({})) as {
    data?: unknown;
    message?: string;
    error?: string;
}; if (response.status === 401) {
    window.location.assign(`/sign-in?redirect_url=${encodeURIComponent("/navigator")}`);
    throw new Error("Authentication required");
} if (!response.ok || payload.data === undefined)
    throw new Error(payload.message || payload.error || "Care guidance is unavailable"); return payload.data; }
export default function CareNavigator() {
    const [lang] = useReyatiLocale();
    const ar = lang === "ar";
    const [workspace, setWorkspace] = useState<Workspace | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => { let active = true; api().then((value) => active && setWorkspace(value as Workspace)).catch((caught) => active && setError(caught instanceof Error ? caught.message : "Unavailable")); return () => { active = false; }; }, []);
    async function assess(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!workspace)
        return; const f = new FormData(event.currentTarget); const redFlags: Record<string, boolean> = {}; for (const [key] of flags) {
        const answer = f.get(`flag:${key}`);
        if (answer !== "yes" && answer !== "no") {
            setError(ar ? "أجب بنعم أو لا على كل سؤال طارئ." : "Answer Yes or No for every emergency question.");
            return;
        }
        redFlags[key] = answer === "yes";
    } setBusy(true); setError(""); try {
        const next = await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operation: "assess", consentAccepted: f.get("consentAccepted") === "on", consentVersion: workspace.consentVersion, locale: lang, concernCategory: f.get("concernCategory"), durationBand: f.get("durationBand"), ageGroup: f.get("ageGroup"), careModePreference: f.get("careModePreference"), redFlags }) }) as Result;
        setResult(next);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
    catch (caught) {
        setError(caught instanceof Error ? caught.message : "Guidance unavailable");
    }
    finally {
        setBusy(false);
    } }
    async function decide(decision: string, destination: string) { if (!result)
        return; setBusy(true); try {
        await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operation: "decision", assessmentId: result.id, version: result.version, decision }) });
        window.location.assign(destination);
    }
    catch (caught) {
        setError(caught instanceof Error ? caught.message : "Decision unavailable");
        setBusy(false);
    } }
    return <main className={`navigator-shell ${ar ? "arabic" : ""}`} dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace><PageHeading eyebrow={ar ? "نقطة بداية للرعاية — وليست تشخيصاً" : "A CARE STARTING POINT — NOT A DIAGNOSIS"} title={ar ? "لنجد المكان المناسب لبدء الرعاية" : "Let’s find where your care could start"} description={ar ? "تساعدك أسئلة منظمة وقواعد أمان واضحة في استكشاف نوع الرعاية المناسب. لا يقرر هذا الدليل مرضاً أو علاجاً أو أنك آمن." : "Structured questions and explicit safety rules help you explore an appropriate type of care. This guide does not decide a condition, treatment, or whether you are safe."} />
        <InlineNote icon="info"><div><b>{ar ? "في حالة طارئة تهدد الحياة في قطر" : "For a life-threatening emergency in Qatar"}</b><p><a href="tel:999">{ar ? "اتصل بـ 999 الآن" : "Call 999 now"}</a> · {ar ? "لا تنتظر نتيجة هذا الدليل." : "Do not wait for this guide."}</p></div></InlineNote>
        {!workspace && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ تحضير قواعد التوجيه" : "Preparing guidance rules"} />}<section className="navigator-workspace">{error && <div className="navigator-alert" role="alert"><span>!</span><p>{error}</p><button type="button" onClick={() => setError("")}>×</button></div>}{result ? <section className={`navigator-result ${result.outcome}`} aria-live="polite"><div className="navigator-result-mark">{result.outcome === "emergency" ? "!" : result.outcome === "routed" ? "→" : "?"}</div><p>{result.outcome === "emergency" ? (ar ? "توقف — قد تكون هذه حالة طارئة" : "STOP — THIS MAY BE AN EMERGENCY") : result.outcome === "routed" ? (ar ? "نقطة بداية مقترحة" : "SUGGESTED CARE STARTING POINT") : (ar ? "نحتاج إلى مزيد من المساعدة" : "MORE HELP IS NEEDED")}</p><h2>{result.outcome === "emergency" ? (ar ? "اتصل بخدمات الطوارئ على 999 الآن" : "Call emergency services on 999 now") : result.recommendedSpecialty ?? (ar ? "تواصل مع دعم كيفايا" : "Contact Qivaya support")}</h2><span>{rationales[result.rationaleCode]?.[ar ? 1 : 0]}</span>{result.outcome === "emergency" ? <div className="navigator-actions"><button disabled={busy} onClick={() => void decide("seek_emergency_help", "tel:999")}>{ar ? "اتصل بـ 999" : "Call 999"}</button><button className="secondary" disabled={busy} onClick={() => setResult(null)}>{ar ? "العودة للأسئلة" : "Return to questions"}</button></div> : result.outcome === "routed" ? <><div className="navigator-plan"><article><small>{ar ? "نوع الزيارة المقترح" : "Suggested visit mode"}</small><b>{result.recommendedCareMode?.replaceAll("_", " ")}</b></article><article><small>{ar ? "مقدمو رعاية مطابقون الآن" : "Matching providers now"}</small><b>{result.providers?.length ?? 0}</b></article></div>{result.preparationQuestions.length > 0 && <div className="navigator-prepare"><h3>{ar ? "استعد لزيارتك" : "Prepare for your visit"}</h3>{result.preparationQuestions.map((question) => <p key={question}>✓ {questionText[question]?.[ar ? 1 : 0]}</p>)}</div>}<div className="navigator-actions"><button disabled={busy} onClick={() => void decide("view_providers", `/providers?specialty=${encodeURIComponent(result.recommendedSpecialty ?? "")}`)}>{ar ? "عرض مقدمي الرعاية الموثّقين" : "View verified providers"}</button><button className="secondary" disabled={busy} onClick={() => setResult(null)}>{ar ? "ابدأ من جديد" : "Start again"}</button></div></> : <div className="navigator-actions"><button disabled={busy} onClick={() => void decide("contact_support", "/support")}>{ar ? "تواصل مع الدعم" : "Contact support"}</button><a href="/providers">{ar ? "تصفح كل الرعاية" : "Browse all care"}</a><button className="secondary" disabled={busy} onClick={() => setResult(null)}>{ar ? "غيّر الإجابات" : "Change answers"}</button></div>}<footer><b>{ar ? "حدود هذه النتيجة" : "Result boundary"}</b><span>{ar ? "قواعد تأسيسية بانتظار المراجعة السريرية. لا يوجد نموذج ذكاء اصطناعي مستخدم. لا تشخيص ولا احتمال مرض ولا توصية علاجية." : "Foundation rules pending clinical review. No AI model is used. No diagnosis, disease probability, or treatment recommendation is produced."}</span><small>{workspace?.rulesetVersion}</small></footer></section> : <form className="navigator-form" onSubmit={assess}><section><div className="navigator-step"><span>1</span><div><b>{ar ? "تحقق من الطوارئ أولاً" : "Check emergencies first"}</b><small>{ar ? "يجب الإجابة على كل سؤال" : "Every question requires an answer"}</small></div></div><div className="navigator-flags">{flags.map(([key, en, arabic]) => <fieldset key={key}><legend>{ar ? arabic : en}</legend><label><input type="radio" name={`flag:${key}`} value="yes" required/>{ar ? "نعم" : "Yes"}</label><label><input type="radio" name={`flag:${key}`} value="no" required/>{ar ? "لا" : "No"}</label></fieldset>)}</div></section><section><div className="navigator-step"><span>2</span><div><b>{ar ? "اختر مجال المشكلة" : "Choose the concern area"}</b><small>{ar ? "اختر أقرب وصف — وليس مرضاً" : "Choose the closest area—not a condition"}</small></div></div><div className="navigator-categories">{categories.map(([value, en, arabic]) => <label key={value}><input type="radio" name="concernCategory" value={value} required/><span>{ar ? arabic : en}</span></label>)}</div></section><section><div className="navigator-step"><span>3</span><div><b>{ar ? "أضف سياقاً منظماً" : "Add structured context"}</b><small>{ar ? "لا نطلب وصفاً طبياً حراً في هذه المرحلة" : "Free-text medical descriptions are not collected in this foundation"}</small></div></div><div className="navigator-fields"><label>{ar ? "منذ متى؟" : "How long?"}<select name="durationBand" required><option value="">{ar ? "اختر" : "Select"}</option><option value="today">{ar ? "اليوم" : "Today"}</option><option value="days">{ar ? "عدة أيام" : "Several days"}</option><option value="weeks">{ar ? "عدة أسابيع" : "Several weeks"}</option><option value="months">{ar ? "أشهر أو أكثر" : "Months or longer"}</option><option value="unsure">{ar ? "غير متأكد" : "Unsure"}</option></select></label><label>{ar ? "الفئة العمرية" : "Age group"}<select name="ageGroup" required><option value="">{ar ? "اختر" : "Select"}</option><option value="child">{ar ? "طفل" : "Child"}</option><option value="adult">{ar ? "بالغ" : "Adult"}</option><option value="older_adult">{ar ? "كبير في السن" : "Older adult"}</option><option value="prefer_not_to_say">{ar ? "أفضل عدم الإجابة" : "Prefer not to say"}</option></select></label><label>{ar ? "طريقة الرعاية المفضلة" : "Preferred care mode"}<select name="careModePreference" required><option value="any">{ar ? "أي طريقة مناسبة" : "Any suitable mode"}</option><option value="in_person">{ar ? "في العيادة" : "In person"}</option><option value="video">{ar ? "فيديو" : "Video"}</option></select></label></div></section><label className="navigator-consent"><input type="checkbox" name="consentAccepted" required/><span><b>{ar ? "أوافق على استخدام هذه الإجابات لغرض توجيه نقطة بداية للرعاية وحفظ سجل قابل للتدقيق في حسابي." : "I consent to these answers being used to suggest a care starting point and to save an auditable record in my account."}</b><small>{ar ? "لن تُستخدم لتشخيص أو وصف علاج. يمكنك التوقف قبل الإرسال." : "They will not be used to diagnose or prescribe. You can stop before submitting."}</small></span></label><button className="navigator-submit" disabled={busy || !workspace}>{busy ? (ar ? "جارٍ التحقق…" : "Checking…") : (ar ? "عرض نقطة بداية للرعاية" : "Show a care starting point")}</button></form>}<aside className="navigator-boundary"><b>{ar ? "كيف يعمل الآن" : "How it works today"}</b><ul><li>{ar ? "قواعد منظمة محددة الإصدار" : "Versioned structured rules"}</li><li>{ar ? "توقف طارئ قبل التوجيه" : "Emergency stop before routing"}</li><li>{ar ? "حالة عدم يقين واضحة" : "Explicit uncertainty state"}</li><li>{ar ? "مقدمو رعاية موثّقون فقط" : "Verified providers only"}</li></ul><p>{ar ? "لا يستخدم هذا الإصدار نموذج ذكاء اصطناعي ولا نصاً طبياً حراً. يحتاج محتوى التوجيه إلى مراجعة سريرية قبل اعتباره جاهزاً للتجربة." : "This version uses no AI model and collects no free-text medical narrative. Routing content requires clinical review before pilot readiness."}</p></aside></section></Workspace></main>;
}
