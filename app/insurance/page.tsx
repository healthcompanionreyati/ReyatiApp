"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/clinical-services.module.css";
import { Action, InlineNote, PageHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Policy = { id: string; payerName: string; planLabel: string; memberReference: string; status: string; eligibilityStatus: string; eligibilityReasonCode?: string; eligibilityVerifiedAt?: string; version: number };
type Request = { id: string; serviceCode: string; serviceLabel: string; status: string; payerName: string; providerName: string; payerReasonCode?: string; payerMessage?: string; authorizationReference?: string; validFrom?: string; validUntil?: string; updatedAt: string };
type Data = { consentVersion: string; payers: Array<{ id: string; name: string }>; policies: Policy[]; requests: Request[] };

async function api(init?: RequestInit) {
  const response = await fetch("/api/insurance", { cache: "no-store", ...init });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/insurance");
    throw new Error("Sign in required");
  }
  if (!response.ok) throw new Error(payload.message || payload.error || "Insurance workspace is unavailable");
  return payload.data as Data;
}

function statusTone(status: string): "neutral" | "success" | "warning" | "danger" {
  if (["approved", "eligible", "active"].includes(status)) return "success";
  if (["declined", "rejected", "withdrawn"].includes(status)) return "danger";
  if (["pending", "submitted", "information_requested"].includes(status)) return "warning";
  return "neutral";
}

export default function InsurancePage() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    setData(await api());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "add_policy", payerOrganizationId: form.get("payer"), memberReference: form.get("member"), planLabel: form.get("plan"), explicitConsent: form.get("consent") === "on", consentVersion: data?.consentVersion }) });
      setNotice(ar ? "تمت إضافة مرجع الوثيقة بأمان." : "Policy reference added securely.");
      event.currentTarget.reset();
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }

  async function withdraw(policy: Policy) {
    setBusy(true);
    setError("");
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "withdraw_policy", policyId: policy.id, version: policy.version }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to withdraw");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content" dir={ar ? "rtl" : "ltr"}><Workspace>
    <PageHeading eyebrow={ar ? "تغطية واضحة، قرار بشري" : "Clear coverage, human decisions"} title={ar ? "اعرف حالة طلبك، دون وعود مبهمة." : "Know where your request stands."} description={ar ? "أضف مرجع وثيقة تجريبياً بموافقتك، ثم تابع التحقق اليدوي وطلب الموافقة المسبقة." : "Add a synthetic policy reference with consent, then follow manual eligibility and prior-authorization review."} />
    <InlineNote><div><b>{ar ? "خصوصية بالحد الأدنى" : "Minimum-necessary privacy"}</b><p>{ar ? "لا نخزن صور بطاقات التأمين أو بيانات الدفع. تُقبل فقط مراجع تجريبية تبدأ بـ SYN-." : "No insurance-card images or payment details are stored. Only reference-only synthetic identifiers beginning with SYN- are accepted."}</p></div></InlineNote>
    {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ فتح مساحة التأمين" : "Opening your insurance workspace"} />}
    {!data && error && <WorkspaceState tone="error" title={ar ? "مساحة التأمين غير متاحة" : "Insurance workspace unavailable"} description={error} actionLabel={ar ? "إعادة المحاولة" : "Try again"} onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <>
      {error && <p className={styles.error}>{error}</p>}
      {notice && <p className={styles.notice}>{notice}</p>}
      <div className={styles.grid}>
        <Surface className={[styles.panel, styles.sticky].join(" ")}>
          <h2>{ar ? "إضافة وثيقة" : "Add policy reference"}</h2>
          <p className={styles.muted}>{ar ? "أنت تملك المرجع ويمكنك سحبه لاحقاً." : "You own this reference and can withdraw it later."}</p>
          <form className={styles.form} onSubmit={submit}>
            <label>{ar ? "شركة التأمين" : "Payer organization"}<select name="payer" required><option value="">{ar ? "اختر" : "Select"}</option>{data.payers.map((payer) => <option key={payer.id} value={payer.id}>{payer.name}</option>)}</select></label>
            <label>{ar ? "مرجع العضو التجريبي" : "Synthetic member reference"}<input name="member" placeholder="SYN-QA-1048" required /></label>
            <label>{ar ? "اسم الخطة" : "Plan label"}<input name="plan" placeholder={ar ? "الخطة الأساسية" : "Essential plan"} required /></label>
            <label className={styles.check}><input type="checkbox" name="consent" required />{ar ? "أوافق صراحة على حفظ هذا المرجع وربطه بحسابي." : "I explicitly consent to store this reference and link it to my account."}</label>
            <Action type="submit" variant="primary" disabled={busy}>{ar ? "حفظ المرجع" : "Save reference"}</Action>
          </form>
        </Surface>
        <div className={styles.list}>
          <Surface className={styles.panel}>
            <h2>{ar ? "وثائقي" : "My policies"}</h2>
            {data.policies.length ? data.policies.map((policy) => <article className={styles.card} key={policy.id}>
              <header><div><small>{policy.payerName}</small><h2>{policy.planLabel}</h2></div><StatusBadge tone={statusTone(policy.eligibilityStatus)}>{policy.eligibilityStatus.replaceAll("_", " ")}</StatusBadge></header>
              <div className={styles.details}>
                <div><span>{ar ? "مرجع العضو" : "Member reference"}</span><b>{policy.memberReference}</b></div>
                <div><span>{ar ? "حالة الوثيقة" : "Policy status"}</span><b>{policy.status}</b></div>
                <div><span>{ar ? "سبب الأهلية" : "Eligibility reason"}</span><b>{policy.eligibilityReasonCode || "—"}</b></div>
              </div>
              {policy.status === "active" && <Action variant="quiet" disabled={busy} onClick={() => void withdraw(policy)}>{ar ? "سحب المرجع" : "Withdraw reference"}</Action>}
            </article>) : <WorkspaceState title={ar ? "لا توجد وثائق" : "No policies yet"} description={ar ? "يمكنك إضافة مرجع تجريبي من النموذج." : "Add a synthetic reference using the form."} />}
          </Surface>
          <Surface className={styles.panel}>
            <h2>{ar ? "طلبات الموافقة" : "Authorization requests"}</h2>
            {data.requests.length ? <div className={styles.list}>{data.requests.map((request) => <article className={styles.card} key={request.id}>
              <header><div><small>{request.payerName} · {request.providerName}</small><h2>{request.serviceLabel}</h2></div><StatusBadge tone={statusTone(request.status)}>{request.status.replaceAll("_", " ")}</StatusBadge></header>
              <div className={styles.details}>
                <div><span>{ar ? "رمز الخدمة" : "Service code"}</span><b>{request.serviceCode}</b></div>
                <div><span>{ar ? "رمز السبب" : "Reason code"}</span><b>{request.payerReasonCode || "—"}</b></div>
                <div><span>{ar ? "مرجع الموافقة" : "Authorization reference"}</span><b>{request.authorizationReference || "—"}</b></div>
              </div>
              {request.payerMessage && <p className={styles.timeline}>{request.payerMessage}</p>}
              {request.status === "approved" && <p className={styles.warning}>{ar ? "هذه الموافقة لا تضمن التغطية أو الدفع. تحقق من الشروط مع شركة التأمين." : "This authorization does not guarantee coverage or payment. Confirm terms with the payer."}</p>}
            </article>)}</div> : <WorkspaceState title={ar ? "لا توجد طلبات موافقة" : "No authorization requests"} description={ar ? "لم يرسل مقدم الرعاية أي طلب بعد." : "Your provider has not submitted a request yet."} />}
          </Surface>
        </div>
      </div>
    </>}
  </Workspace></main>;
}
