"use client";
import { FormEvent, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { InlineNote, PageHeading, Workspace, WorkspaceState } from "@/app/ui/Workspace";
type Dependent = {
    id: string;
    displayName: string;
    dateOfBirth: string;
    ageOfMajorityReviewAt: string;
    assignmentId: string;
    authorityType: string;
    status: string;
    version: number;
    nominations: {
        id: string;
        nomineeEmail: string;
        status: string;
        expiresAt: string;
    }[];
};
type Data = {
    dependents: Dependent[];
    runtime: {
        dependentCareAccess: boolean;
        emergencyAccess: boolean;
        ageOfMajorityTransition: boolean;
    };
};
async function api(init?: RequestInit) { const response = await fetch("/api/dependent-care", { credentials: "same-origin", ...init }), payload = await response.json().catch(() => ({})) as {
    data?: unknown;
    message?: string;
    error?: string;
}; if (response.status === 401) {
    window.location.assign("/sign-in?redirect_url=/family/dependents");
    throw new Error("Authentication required");
} if (!response.ok || payload.data === undefined)
    throw new Error(payload.message || payload.error || "Dependent lifecycle unavailable"); return payload.data; }
export default function DependentsPage() {
    const { lang } = useReyatiLocale(), ar = lang === "ar", [data, setData] = useState<Data | null>(null), [selectedId, setSelectedId] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState(""), [acceptPath, setAcceptPath] = useState("");
    const selected = data?.dependents.find(item => item.id === selectedId) ?? data?.dependents[0];
    const load = async () => { try {
        const next = await api() as Data;
        setData(next);
        setSelectedId(value => value || next.dependents[0]?.id || "");
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "Unable to load");
    } };
    useEffect(() => { const token = new URLSearchParams(window.location.search).get("nomination"); Promise.resolve().then(async () => { if (token) {
        await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept", token }) });
        window.history.replaceState({}, "", "/family/dependents");
        setNotice("Guardian nomination accepted; verification is still required.");
    } await load(); }).catch(e => setError(e instanceof Error ? e.message : "Unable to accept nomination")); }, []);
    const nominate = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!selected)
        return; const form = new FormData(event.currentTarget); setBusy(true); setError(""); try {
        const result = await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "nominate", dependentId: selected.id, email: form.get("email"), authorityType: form.get("authorityType") }) }) as {
            acceptPath: string;
        };
        setAcceptPath(`${window.location.origin}${result.acceptPath}`);
        setNotice(ar ? "تم إنشاء ترشيح مرتبط بالبريد دون منح صلاحية." : "Email-bound nomination created without granting authority.");
        await load();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "Unable to nominate");
    }
    finally {
        setBusy(false);
    } };
    const withdraw = async () => { if (!selected)
        return; setBusy(true); try {
        await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "withdraw", assignmentId: selected.assignmentId, version: selected.version }) });
        setNotice(ar ? "تم سحب سجل الوصاية." : "Guardianship record withdrawn.");
        await load();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "Unable to withdraw");
    }
    finally {
        setBusy(false);
    } };
    return <main className="wallet-shell" dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace><PageHeading eyebrow={ar ? "سلطة منفصلة وقابلة للسحب" : "Separate, revocable authority"} title={ar ? "دورة حياة التابع والوصي" : "Dependant & Guardian Lifecycle"} description={ar ? "رشّح وصياً إضافياً عبر بريد موثّق واسحب سجلك دون إنشاء حساب بالغ أو تفعيل وصول للرعاية." : "Nominate an additional guardian through an email-bound flow and withdraw the record without creating an adult account or enabling care access."} />
        <InlineNote icon="shield"><div><b>{ar ? "لا وصول تلقائي للرعاية" : "No automatic care access"}</b><p>{ar ? "يتطلب كل وصي تحققاً مستقلاً، ويظل الوصول معطلاً بعد القبول." : "Every guardian requires independent verification, and access stays disabled after acceptance."}</p></div></InlineNote>
        {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ تحميل دورة حياة العائلة" : "Loading family lifecycle"} />}<section className="wallet-content">{error && <div className="lifecycle-alert error"><span>{error}</span><button onClick={() => setError("")}>×</button></div>}{notice && <div className="lifecycle-alert success"><span>✓ {notice}</span><button onClick={() => setNotice("")}>×</button></div>}{acceptPath && <div className="wallet-notice"><span>i</span><p><b>{ar ? "رابط ترشيح يدوي" : "Manual nomination link"}</b><br /><code>{acceptPath}</code></p></div>}{data && <section className="lifecycle-summary"><article><b>{data.runtime.dependentCareAccess ? "ACTIVE" : "GATED"}</b><span>{ar ? "كل سلطة الرعاية" : "all care authority"}</span></article><div><b>{ar ? "لا وصول طوارئ ولا انتقال تلقائي" : "No emergency access or automatic transition"}</b><p>{ar ? "يتطلب كل وصي تحققاً مستقلاً. الوصول يظل معطلاً بعد القبول." : "Every guardian requires independent verification. Access stays disabled after acceptance."}</p></div></section>}<section className="lifecycle-grid"><div className="lifecycle-classes">{data?.dependents.map(item => <button type="button" key={item.id} className={selected?.id === item.id ? "active" : ""} onClick={() => setSelectedId(item.id)}><span>♧</span><div><b>{item.displayName}</b><small>{item.authorityType} · {item.status}</small></div><i className={item.status === "governance_verified" ? "approved" : "draft"}>{item.status}</i></button>)}</div><aside className="lifecycle-editor">{selected ? <><div className="lifecycle-editor-head"><p>{ar ? "مراجعة سن الرشد" : "AGE-OF-MAJORITY REVIEW"}</p><h2>{selected.displayName}</h2><span>{selected.ageOfMajorityReviewAt} · {ar ? "لا انتقال تلقائي" : "no automatic transition"}</span></div>{selected.status === "governance_verified" && <form onSubmit={nominate}><label>{ar ? "بريد الوصي الإضافي" : "Additional guardian email"}<input name="email" type="email" required/></label><label>{ar ? "نوع السلطة" : "Authority type"}<select name="authorityType"><option value="parent">Parent</option><option value="court_guardian">Court guardian</option><option value="other_guardian">Other guardian</option></select></label><button disabled={busy}>{ar ? "إنشاء ترشيح" : "Create nomination"}</button></form>}<section className="lifecycle-timeline"><h3>{ar ? "الترشيحات" : "Nominations"}</h3>{selected.nominations.map(item => <article key={item.id}><span>•</span><div><b>{item.nomineeEmail}</b><p>{item.status}</p></div></article>)}</section>{!["withdrawn", "rejected"].includes(selected.status) && <button className="danger" disabled={busy} onClick={() => void withdraw()}>{ar ? "سحب سجل الوصاية" : "Withdraw guardianship record"}</button>}</> : <p className="lifecycle-state">{ar ? "أنشئ طلب تابع من صفحة وصول العائلة أولاً." : "Create a dependant request from Family access first."}</p>}</aside></section></section></Workspace></main>;
}
