"use client";

import ModalLayer from "@/app/ui/ModalLayer";
import { useEffect, useState } from "react";
import ConfirmActionDialog from "@/app/components/ConfirmActionDialog";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import Icon from "@/app/ui/Icon";
import { Action, ActionLink, EmptyState, PageHeading, StatusBadge, Surface, Workspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";

type Managed = {
  id: string; subjectLabel: string; subjectName: string | null; subjectUserId: string | null; relationshipType: string; status: string;
  appointmentsAccess: boolean; recordsAccess: boolean; paymentsAccess: boolean; expiresAt: string | null; version: number;
};
type Delegated = {
  id: string; managerName: string; relationshipType: string; status: string;
  appointmentsAccess: boolean; recordsAccess: boolean; paymentsAccess: boolean; expiresAt: string | null; version: number;
};
type Invitation = { id: string; relationshipId: string; email: string; status: string; expiresAt: string };
type FamilyData = { managed: Managed[]; delegated: Delegated[]; invitations: Invitation[] };

function label(value: string, ar = false) { const labels: Record<string, string> = { dependent: "تابع", adult_family: "فرد بالغ من العائلة", caregiver: "مقدم رعاية", pending_verification: "بانتظار التحقق", pending_consent: "بانتظار الموافقة", active: "نشط", revoked: "ملغي" }; return ar ? labels[value] || value.replaceAll("_", " ") : value.replaceAll("_", " ").replace(/^./, (character) => character.toUpperCase()); }
function initials(value: string) { return value.split(/\s+|@/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "FM"; }

async function request(body?: Record<string, unknown>, signal?: AbortSignal) {
  const response = await fetch("/api/family", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal } : { cache: "no-store", signal });
  const payload = await response.json().catch(() => ({})) as { data?: FamilyData | { acceptPath?: string | null; delivery?: "queued" | "manual" }; message?: string; error?: string };
  if (response.status === 401) {
    window.location.assign("/sign-in?redirect_url=/family");
    throw new Error("Authentication required");
  }
  if (!response.ok) throw new Error(payload.message || payload.error || "Request failed");
  return payload.data;
}

export default function Family() {
  const [lang] = useReyatiLocale(); const ar = lang === "ar";
  const [data, setData] = useState<FamilyData>({ managed: [], delegated: [], invitations: [] });
  const [tab, setTab] = useState<"managed" | "delegated">("managed");
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<"dependent" | "adult_family" | "caregiver">("dependent");
  const [subjectLabel, setSubjectLabel] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [authorityType, setAuthorityType] = useState<"parent" | "court_guardian" | "other_guardian">("parent");
  const [email, setEmail] = useState("");
  const [permissions, setPermissions] = useState({ appointmentsAccess: true, recordsAccess: false, paymentsAccess: false });
  const [acceptLink, setAcceptLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revoking, setRevoking] = useState<{ id: string; label: string; consent: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const token = new URLSearchParams(window.location.search).get("invitation");
    Promise.resolve().then(async () => {
      if (token) {
        await request({ action: "accept", token }, controller.signal);
        window.history.replaceState({}, "", "/family");
      }
      return request(undefined, controller.signal);
    }).then((result) => {
      if (active && result && "managed" in result) {
        setData(result); if (token) { setTab("delegated"); setNotice("Care access invitation accepted."); }
      }
    }).catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : "Family access is unavailable."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, []);

  async function reload() {
    const result = await request();
    if (result && "managed" in result) setData(result);
  }

  async function retry() {
    setLoading(true); setError("");
    try { await reload(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Family access is unavailable."); }
    finally { setLoading(false); }
  }

  async function submitRelationship() {
    setSaving(true); setError(""); setAcceptLink("");
    try {
      if (kind === "dependent") {
        await request({ action: "create_dependent", subjectLabel, dateOfBirth, authorityType, relationshipType: "dependent" });
        setNotice("Dependent request created. No care access is active until verification is completed.");
      } else {
        const result = await request({ action: "invite_adult", email, relationshipType: kind, ...permissions });
        if (result && "acceptPath" in result && result.acceptPath) setAcceptLink(`${window.location.origin}${result.acceptPath}`);
        setNotice(result && "delivery" in result && result.delivery === "queued"
          ? "Consent invitation queued for email delivery. Access remains inactive until the invited account accepts."
          : "Consent invitation created. Access remains inactive until the invited account accepts.");
      }
      setAdding(false); setSubjectLabel(""); setDateOfBirth(""); setEmail(""); await reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The relationship could not be created."); }
    finally { setSaving(false); }
  }

  async function revoke(relationshipId: string) {
    setSaving(true); setError("");
    try { await request({ action: "revoke", relationshipId }); setRevoking(null); setNotice("Care relationship revoked."); await reload(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Access could not be revoked."); }
    finally { setSaving(false); }
  }

  const permissionSummary = (appointmentsAccess: boolean, recordsAccess: boolean, paymentsAccess: boolean) => <div className={ui.summaryGrid}>
    <span className={ui.summaryItem}><b>{ar ? "المواعيد" : "Appointments"}</b><small>{appointmentsAccess ? (ar ? "مسموح" : "Allowed") : (ar ? "غير مسموح" : "Not allowed")}</small></span>
    <span className={ui.summaryItem}><b>{ar ? "السجلات الصحية" : "Health records"}</b><small>{recordsAccess ? (ar ? "مسموح" : "Allowed") : (ar ? "غير مسموح" : "Not allowed")}</small></span>
    <span className={ui.summaryItem}><b>{ar ? "المدفوعات" : "Payments"}</b><small>{paymentsAccess ? (ar ? "مسموح" : "Allowed") : (ar ? "غير مسموح" : "Not allowed")}</small></span>
  </div>;

  return <main className={ui.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <Workspace><div className={ui.stack}>
      <PageHeading eyebrow={ar ? "رعاية مشتركة بموافقة صريحة" : "Care together, with consent"} title={ar ? "رعاية العائلة والرعاية المفوضة" : "Family & delegated care"} description={ar ? "أنشئ طلبات علاقات موثقة وصلاحيات صريحة قابلة للإلغاء دون دمج حساب أو سجل صحي لأي شخص." : "Create verified relationship requests and explicit, revocable permission grants without merging anyone’s account or health record."} actions={<Action variant="primary" icon="users" onClick={() => setAdding(true)}>{ar ? "إضافة علاقة" : "Add relationship"}</Action>} />
      <div className={ui.note}><span className={ui.noteIcon}><Icon name="shield" /></span><div><b>{ar ? "اسم العائلة لا يمنح وصولاً تلقائياً أبداً." : "A separate dependant profile—not an adult account."}</b><p>{ar ? "يبقى التابعون مقفلين حتى اكتمال التحقق. يجب على البالغين ومقدمي الرعاية قبول دعوة مرتبطة بالبريد الإلكتروني قبل تفعيل أي صلاحية." : "Dependents remain locked pending verification. Adults and caregivers must accept an email-bound invitation before any permission becomes active."}</p></div></div>
      {error && <div className={`${ui.feedback} ${ui.feedbackError}`}><p>{error}</p><Action onClick={() => void retry()}>{ar ? "حاول مرة أخرى" : "Try again"}</Action></div>}
      {notice && <div className={`${ui.feedback} ${ui.feedbackSuccess}`}><p>{notice}</p><Action variant="quiet" onClick={() => setNotice("")}>{ar ? "إغلاق" : "Dismiss"}</Action></div>}
      {acceptLink && <div className={ui.feedback}><div><b>{ar ? "رابط دعوة الموافقة" : "Consent invitation link"}</b><p>{ar ? "شارك هذا الرابط فقط مع مالك البريد الإلكتروني المدعو. تنتهي صلاحيته خلال سبعة أيام." : "Share this link only with the invited email owner. It expires in seven days."}</p><code>{acceptLink}</code></div><Action onClick={() => void navigator.clipboard.writeText(acceptLink)}>{ar ? "نسخ الرابط" : "Copy link"}</Action></div>}
      <Surface>
        <div className={ui.tabs}><div className={ui.tabList} role="tablist"><button role="tab" aria-selected={tab === "managed"} className={`${ui.tab} ${tab === "managed" ? ui.tabActive : ""}`} onClick={() => setTab("managed")}>{ar ? "العلاقات التي أديرها" : "Relationships I manage"}<span>{data.managed.length}</span></button><button role="tab" aria-selected={tab === "delegated"} className={`${ui.tab} ${tab === "delegated" ? ui.tabActive : ""}`} onClick={() => setTab("delegated")}>{ar ? "الوصول إلى رعايتي" : "Access to my care"}<span>{data.delegated.length}</span></button></div></div>
        {loading ? <EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل علاقات الرعاية" : "Loading care relationships"} description={ar ? "جارٍ التحقق من حالة الموافقة الحالية." : "Checking current consent and verification state."} /> : error ? <EmptyState icon="info" title={ar ? "وصول العائلة غير متاح" : "Family access unavailable"} /> : tab === "managed" ? <div className={ui.list}>
          {data.managed.length === 0 && <EmptyState icon="users" title={ar ? "لا توجد علاقات رعاية بعد" : "No care relationships yet"} description={ar ? "أضف طلب تحقق لتابع أو ادعُ شخصاً بالغاً للموافقة." : "Add a dependent verification request or invite an adult to consent."}><Action onClick={() => setAdding(true)}>{ar ? "إضافة علاقة" : "Add relationship"}</Action></EmptyState>}
          {data.managed.map((item) => <article className={ui.row} key={item.id}><span className={ui.avatar}>{initials(item.subjectName || item.subjectLabel)}</span><div className={ui.rowCopy}><b>{item.subjectName || item.subjectLabel}</b><small>{label(item.relationshipType, ar)}</small>{permissionSummary(item.appointmentsAccess, item.recordsAccess, item.paymentsAccess)}</div><StatusBadge tone={item.status === "active" ? "success" : item.status === "revoked" ? "danger" : "warning"}>{label(item.status, ar)}</StatusBadge><div className={ui.rowActions}>{item.status === "active" && item.subjectUserId && item.appointmentsAccess && <><ActionLink href={`/appointments?subjectUserId=${encodeURIComponent(item.subjectUserId)}`}>{ar ? "المواعيد" : "Appointments"}</ActionLink><ActionLink href={`/providers?subjectUserId=${encodeURIComponent(item.subjectUserId)}`}>{ar ? "حجز رعاية" : "Book care"}</ActionLink></>}{item.status === "active" && item.subjectUserId && item.recordsAccess && <ActionLink href={`/wallet?subjectUserId=${encodeURIComponent(item.subjectUserId)}`}>{ar ? "السجلات" : "Records"}</ActionLink>}{item.status === "active" && item.subjectUserId && item.paymentsAccess && <ActionLink href={`/payments?subjectUserId=${encodeURIComponent(item.subjectUserId)}`}>{ar ? "المدفوعات" : "Payments"}</ActionLink>}{item.status !== "revoked" && <Action variant="quiet" disabled={saving} onClick={() => setRevoking({ id: item.id, label: item.subjectName || item.subjectLabel, consent: false })}>{ar ? "إلغاء العلاقة" : "Revoke"}</Action>}</div></article>)}
        </div> : <div className={ui.list}>
          {data.delegated.length === 0 && <EmptyState icon="users" title={ar ? "لم يفوض أحد الوصول" : "No one has delegated access"} description={ar ? "ستظهر هنا الدعوات المقبولة للوصول إلى رعايتك." : "Accepted invitations granting access to your care will appear here."} />}
          {data.delegated.map((item) => <article className={ui.row} key={item.id}><span className={ui.avatar}>{initials(item.managerName)}</span><div className={ui.rowCopy}><b>{item.managerName}</b><small>{label(item.relationshipType, ar)}{item.expiresAt ? ` · ${new Date(item.expiresAt).toLocaleString(ar ? "ar-QA" : "en-QA")}` : ""}</small>{permissionSummary(item.appointmentsAccess, item.recordsAccess, item.paymentsAccess)}</div><StatusBadge tone="success">{ar ? "نشط" : "Active"}</StatusBadge><div className={ui.rowActions}><Action variant="quiet" disabled={saving} onClick={() => setRevoking({ id: item.id, label: item.managerName, consent: true })}>{ar ? "إلغاء الموافقة" : "Revoke consent"}</Action></div></article>)}
        </div>}
      </Surface>
    </div></Workspace>
    {adding && <ModalLayer onMouseDown={(event) => event.target === event.currentTarget && setAdding(false)}><section className={`${ui.drawer} modal`}><button className="modal-close" onClick={() => setAdding(false)} aria-label={ar ? "إغلاق" : "Close"}>×</button><p className={ui.drawerEyebrow}>{ar ? "إضافة علاقة موثقة" : "Add a verified relationship"}</p><h2>{ar ? "اختر مسار الموافقة" : "Choose the consent path"}</h2><div className={ui.choiceGrid}>{([['dependent', ar ? 'طفل أو تابع' : 'Child or dependent', ar ? 'طلب تحقق مقفل' : 'Locked verification request'], ['adult_family', ar ? 'فرد بالغ من العائلة' : 'Adult family member', ar ? 'موافقة مرتبطة بالبريد' : 'Email-bound consent'], ['caregiver', ar ? 'مقدم رعاية' : 'Caregiver', ar ? 'وصول ينتهي بعد 30 يوماً' : 'Access expires after 30 days']] as const).map(([value, title, text]) => <button type="button" className={`${ui.choiceCard} ${kind === value ? ui.choiceCardActive : ""}`} key={value} onClick={() => setKind(value)}><span><Icon name="users" /></span><span><b>{title}</b><small>{text}</small></span>{kind === value && <Icon name="check" />}</button>)}</div><div className={ui.formGrid}>{kind === "dependent" ? <><label>{ar ? "اسم التابع المعروض" : "Dependent display name"}<input maxLength={80} value={subjectLabel} onChange={(event) => setSubjectLabel(event.target.value)} /></label><label>{ar ? "تاريخ الميلاد" : "Date of birth"}<input type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} required/></label><label>{ar ? "نوع السلطة" : "Authority type"}<select value={authorityType} onChange={(event) => setAuthorityType(event.target.value as typeof authorityType)}><option value="parent">{ar ? "والد/والدة" : "Parent"}</option><option value="court_guardian">{ar ? "وصي بأمر المحكمة" : "Court guardian"}</option><option value="other_guardian">{ar ? "وصي آخر" : "Other guardian"}</option></select></label></> : <><label>{ar ? "البريد الإلكتروني للحساب المدعو" : "Invited account email"}<input type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="person@example.com"/></label>{([['appointmentsAccess', ar ? 'المواعيد' : 'Appointments'], ['recordsAccess', ar ? 'السجلات الصحية' : 'Health records'], ['paymentsAccess', ar ? 'المدفوعات' : 'Payments']] as const).map(([key, text]) => <label key={key}><span><input type="checkbox" checked={permissions[key]} onChange={(event) => setPermissions((current) => ({ ...current, [key]: event.target.checked }))}/> {text}</span></label>)}</>}<div className={ui.policy}>{ar ? "إنشاء علاقة لا يدمج الحسابات ولا يكشف المعلومات الصحية. تبقى الصلاحيات غير نشطة حتى اكتمال التحقق أو الموافقة." : "Creating a relationship does not merge accounts or expose health information. Permissions remain inactive until verification or consent is complete."}</div><Action variant="primary" disabled={saving || (kind === "dependent" ? !subjectLabel.trim() || !dateOfBirth : !email.trim())} onClick={() => void submitRelationship()}>{saving ? (ar ? "جارٍ الحفظ…" : "Saving…") : kind === "dependent" ? (ar ? "إنشاء طلب تحقق" : "Create verification request") : (ar ? "إنشاء دعوة موافقة" : "Create consent invitation")}</Action></div></section></ModalLayer>}
    <ConfirmActionDialog locale={lang} open={Boolean(revoking)} title={ar ? (revoking?.consent ? `إلغاء وصول ${revoking.label}؟` : `إلغاء العلاقة مع ${revoking?.label ?? "هذا الشخص"}؟`) : (revoking?.consent ? `Revoke ${revoking.label}’s access?` : `Revoke the relationship with ${revoking?.label ?? "this person"}?`)} description={ar ? (revoking?.consent ? "سيفقد هذا الحساب فوراً كل صلاحية منحتها سابقاً." : "ستصبح علاقة الرعاية وكل الصلاحيات المسجلة غير نشطة فوراً.") : (revoking?.consent ? "This account will immediately lose every permission you previously granted." : "The care relationship and every recorded permission will become inactive immediately.")} consequence={ar ? "تتطلب استعادة الوصول دعوة جديدة والتحقق والموافقة." : "Restoring access requires a new invitation, verification, and consent flow."} confirmLabel={ar ? (revoking?.consent ? "إلغاء الموافقة" : "إلغاء العلاقة") : (revoking?.consent ? "Revoke consent" : "Revoke relationship")} busyLabel={ar ? "جارٍ الإلغاء…" : "Revoking…"} busy={saving} onCancel={() => setRevoking(null)} onConfirm={() => revoking && void revoke(revoking.id)}/>
  </main>;
}
