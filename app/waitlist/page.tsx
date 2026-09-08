"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { InlineNote, PageHeading, Workspace, WorkspaceState } from "@/app/ui/Workspace";
import { reyatiDate } from "@/lib/reyati-i18n";
type Offer = {
    id: string;
    scheduledStart: string;
    expiresAt: string;
    status: string;
};
type Item = {
    id: string;
    providerId: string;
    status: string;
    earliestDate: string;
    latestDate: string;
    timePreference: string;
    version: number;
    offers: Offer[];
};
type Data = {
    catalog: Array<{
        providerId: string;
        providerName: string;
        serviceLocationId: string;
        mode: string;
        durationMinutes: number;
    }>;
    requests: Item[];
    boundary: string;
};
async function api(init?: RequestInit) { const r = await fetch("/api/waitlist", { cache: "no-store", credentials: "same-origin", ...init }), p = await r.json().catch(() => ({})) as {
    data?: unknown;
    message?: string;
    error?: string;
}; if (r.status === 401) {
    location.assign("/sign-in?redirect_url=/waitlist");
    throw Error("Authentication required");
} if (!r.ok || p.data === undefined)
    throw Error(p.message || p.error || "Waitlist unavailable"); return p.data; }
export default function Waitlist() { const { lang } = useReyatiLocale(), ar = lang === "ar", [data, setData] = useState<Data | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState(""); const load = useCallback(async () => { try {
    setData(await api() as Data);
}
catch (e) {
    setError(e instanceof Error ? e.message : "Unavailable");
} }, []); useEffect(() => { queueMicrotask(() => void load()); }, [load]); async function join(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const f = e.currentTarget, v = new FormData(f); setBusy(true); try {
    await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "join", serviceLocationId: v.get("service"), earliestDate: v.get("earliest"), latestDate: v.get("latest"), timePreference: v.get("preference") }) });
    f.reset();
    setNotice(ar ? "تمت إضافتك إلى قائمة الانتظار." : "You joined the waitlist.");
    await load();
}
catch (e) {
    setError(e instanceof Error ? e.message : "Unable to join");
}
finally {
    setBusy(false);
} } async function act(item: Item, action: string, offerId?: string) { setBusy(true); try {
    await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, requestId: item.id, version: item.version, offerId }) });
    setNotice(action === "accept_offer" ? (ar ? "تم إنشاء طلب موعد للمراجعة." : "Your appointment request was created.") : (ar ? "تم سحب الطلب." : "Request withdrawn."));
    await load();
}
catch (e) {
    setError(e instanceof Error ? e.message : "Unable to update");
}
finally {
    setBusy(false);
} } return <main className="wait-shell" dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace><PageHeading eyebrow={ar ? "رعاية أبكر، بقرارك" : "Earlier care, your decision"} title={ar ? "دع الفرصة تأتي إليك" : "Let an earlier opening come to you"} description={ar ? "حدد نافذتك المفضلة. يمكن لمقدم الرعاية عرض موعد، ولا يتم الحجز إلا بعد قبولك." : "Set your preferred window. Your provider may offer a slot, and nothing is booked until you accept."} />
        <InlineNote icon="calendar"><div><b>{ar ? "أنت تتحكم في الحجز" : "You stay in control"}</b><p>{ar ? "العرض لا يصبح طلب موعد حتى تقبله." : "An offered opening does not become an appointment request until you accept it."}</p></div></InlineNote>
        {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ تحميل قائمة الانتظار" : "Loading waitlist"} />}<section className="wait-body">{error && <div className="experience-alert error">{error}</div>}{notice && <div className="experience-alert success">{notice}</div>}<div className="wait-grid"><form onSubmit={join}><p>JOIN A WAITLIST</p><h2>{ar ? "أخبرنا بما يناسبك" : "Tell us what works"}</h2><label>{ar ? "مقدم الرعاية والخدمة" : "Provider & service"}<select name="service" required defaultValue=""><option value="" disabled>{ar ? "اختر" : "Choose"}</option>{data?.catalog.map(x => <option key={x.serviceLocationId} value={x.serviceLocationId}>{x.providerName} · {x.mode} · {x.durationMinutes} min</option>)}</select></label><div><label>{ar ? "من" : "From"}<input name="earliest" type="date" required/></label><label>{ar ? "حتى" : "Until"}<input name="latest" type="date" required/></label></div><label>{ar ? "الوقت المفضل" : "Preferred time"}<select name="preference"><option value="any">Any time</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label><button disabled={busy}>{ar ? "الانضمام إلى قائمة الانتظار" : "Join waitlist"}</button><small>{data?.boundary}</small></form><section className="wait-list"><div><p>MY REQUESTS</p><b>{data?.requests.length ?? 0}</b></div>{data?.requests.map(item => { const offer = item.offers.find(o => o.status === "offered"); return <article key={item.id}><div><b>{item.earliestDate} → {item.latestDate}</b><span>{item.timePreference} · {item.status}</span></div>{offer && <aside><p>{ar ? "موعد متاح" : "A slot is available"}</p><h3>{reyatiDate(offer.scheduledStart, lang, { dateStyle: "full", timeStyle: "short" })}</h3><small>{ar ? "ينتهي العرض" : "Offer expires"} {reyatiDate(offer.expiresAt, lang, { timeStyle: "short" })}</small><button disabled={busy} onClick={() => void act(item, "accept_offer", offer.id)}>{ar ? "قبول وإنشاء طلب الموعد" : "Accept & request appointment"}</button></aside>}{item.status === "waiting" && <button className="quiet" disabled={busy} onClick={() => void act(item, "withdraw")}>{ar ? "سحب" : "Withdraw"}</button>}</article>; })}{data && !data.requests.length && <p className="wait-empty">{ar ? "لا توجد طلبات حتى الآن." : "No waitlist requests yet."}</p>}</section></div></section></Workspace></main>; }
