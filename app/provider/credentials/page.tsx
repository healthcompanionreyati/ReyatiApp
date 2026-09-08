"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "./verification-lifecycle.module.css";
type Submission = {
  id: string;
  authorityName: string;
  licenceReference: string;
  specialtyScope: string;
  affiliationReference: string;
  evidenceReferencesJson: string;
  expiresAt: string;
  status: string;
  affectedServiceCount: number;
  impactPreviewedAt: string | null;
  version: number;
};
type Data = {
  provider: { organizationName: string; verificationStatus: string };
  submissions: Submission[];
  expiryPolicy: { warningDays: number[] };
};
const initial = {
  authorityName: "",
  licenceReference: "",
  specialtyScope: "",
  affiliationReference: "",
  evidenceReferences: "",
  expiresAt: "",
  priorSubmissionId: "",
};
const label = (value: string) => value.replaceAll("_", " ");
export default function ProviderCredentials() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [draft, setDraft] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/provider/credentials", {
          cache: "no-store",
        }),
        payload = (await response.json()) as { data?: Data; message?: string };
      if (response.status === 401) {
        window.location.assign("/sign-in?redirect_url=/provider/credentials");
        return;
      }
      if (!response.ok || !payload.data)
        throw new Error(payload.message ?? "Unable to load credentials.");
      setData(payload.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load credentials.");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, message: string) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/provider/credentials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        payload = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Action failed.");
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };
  const create = async (event: FormEvent) => {
    event.preventDefault();
    await post(
      {
        action: "create",
        ...draft,
        evidenceReferences: draft.evidenceReferences
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        expiresAt: new Date(draft.expiresAt).toISOString(),
        priorSubmissionId: draft.priorSubmissionId || null,
      },
      ar ? "تم حفظ مسودة الأدلة الخاصة." : "Private evidence draft saved.",
    );
    setDraft(initial);
  };
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={ar ? "دليل مهني متجدد" : "Renewable professional evidence"}
      title={
        ar
          ? "صلاحية الاعتماد وإعادة التحقق"
          : "Credential expiry & re-verification"
      }
      description={
        ar
          ? "سجل بإصدارات للترخيص والنطاق التخصصي والانتماء مع تنبيهات انتهاء ومراجعة بشرية مستقلة."
          : "A versioned licence, specialty-scope and affiliation record with expiry visibility and independent human review."
      }
      boundaryTitle={ar ? "حد تشغيلي واضح" : "Clear operational boundary"}
      boundaryDescription={
        ar
          ? "اعتماد السجل لا يفعّل الملف أو يعلّقه أو يلغي نشر الخدمات تلقائياً، ولا يتم الاتصال بجهة الترخيص خارجياً."
          : "Recording approval never activates, suspends, or unpublishes a provider or service automatically, and no licensing authority is contacted."
      }
      companionHref="/provider/organization-verification"
      companionLabel={ar ? "تحقق المؤسسة" : "Organization verification"}
    >
      <div className={styles.content}>
        {notice && <div className={styles.notice}>{notice}</div>}
        {error && (
          <div className={styles.error} role="alert">
            {error} <button onClick={() => void load()}>Retry</button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>{ar ? "مسودة الاعتماد" : "Credential evidence draft"}</h2>
                  <p>
                    {data.provider.organizationName} ·{" "}
                    {label(data.provider.verificationStatus)}
                  </p>
                </div>
                <span className={styles.badge}>
                  {ar ? "خاص حتى الإرسال" : "private until submitted"}
                </span>
              </div>
              <form className={styles.form} onSubmit={create}>
                <label>
                  {ar ? "جهة الترخيص" : "Licensing authority"}
                  <input
                    required
                    minLength={2}
                    maxLength={160}
                    value={draft.authorityName}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, authorityName: e.target.value }))
                    }
                  />
                </label>
                <label>
                  {ar ? "مرجع الترخيص" : "Licence reference"}
                  <input
                    required
                    value={draft.licenceReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        licenceReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {ar ? "النطاق التخصصي" : "Specialty scope"}
                  <input
                    required
                    value={draft.specialtyScope}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        specialtyScope: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {ar ? "مرجع الانتماء" : "Affiliation reference"}
                  <input
                    required
                    value={draft.affiliationReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        affiliationReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {ar ? "تاريخ الانتهاء" : "Expiry date"}
                  <input
                    required
                    type="date"
                    value={draft.expiresAt}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, expiresAt: e.target.value }))
                    }
                  />
                </label>
                <label>
                  {ar ? "إعادة تحقق من سجل سابق" : "Re-verify a prior record"}
                  <select
                    value={draft.priorSubmissionId}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        priorSubmissionId: e.target.value,
                      }))
                    }
                  >
                    <option value="">
                      {ar ? "اعتماد جديد" : "New credential"}
                    </option>
                    {data.submissions
                      .filter((x) =>
                        ["approved_recorded", "expired", "suspended"].includes(
                          x.status,
                        ),
                      )
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.licenceReference}
                        </option>
                      ))}
                  </select>
                </label>
                <label className={styles.wide}>
                  {ar
                    ? "مراجع الأدلة — مرجع واحد في كل سطر"
                    : "Evidence references — one bounded reference per line"}
                  <textarea
                    required
                    rows={4}
                    value={draft.evidenceReferences}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        evidenceReferences: e.target.value,
                      }))
                    }
                  />
                </label>
                <button className={styles.primary} disabled={busy}>
                  {ar ? "حفظ مسودة خاصة" : "Save private draft"}
                </button>
              </form>
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>{ar ? "سجل الاعتماد" : "Credential register"}</h2>
                  <p>
                    {ar
                      ? `تنبيهات قبل ${data.expiryPolicy.warningDays.join("، ")} يوماً`
                      : `Warnings at ${data.expiryPolicy.warningDays.join(", ")} days before expiry`}
                  </p>
                </div>
                <span className={styles.badge}>{data.submissions.length}</span>
              </div>
              {!data.submissions.length ? (
                <div className={styles.empty}>
                  {ar
                    ? "لا توجد مسودات بعد."
                    : "No credential submissions yet."}
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.submissions.map((item) => (
                    <article className={styles.card} key={item.id}>
                      <header>
                        <div>
                          <small>{item.authorityName}</small>
                          <h3>{item.specialtyScope}</h3>
                        </div>
                        <span className={styles.badge}>
                          {label(item.status)}
                        </span>
                      </header>
                      <p>
                        {item.licenceReference} · {item.affiliationReference}
                      </p>
                      <div className={styles.meta}>
                        <span>
                          {ar ? "الانتهاء" : "expires"}:{" "}
                          {new Date(item.expiresAt).toLocaleDateString(
                            ar ? "ar-QA" : "en-QA",
                          )}
                        </span>
                        <span>
                          {item.affectedServiceCount}{" "}
                          {ar ? "خدمة متأثرة" : "services in preview"}
                        </span>
                        <span>revision {item.version}</span>
                        <span>
                          {ar ? "تغيير تشغيلي: لا" : "runtime change: no"}
                        </span>
                      </div>
                      <div className={styles.actions}>
                        {[
                          "draft",
                          "reverification_draft",
                          "returned",
                          "clarification_requested",
                        ].includes(item.status) && (
                          <>
                            <button
                              className={styles.secondary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "preview",
                                    submissionId: item.id,
                                    version: item.version,
                                  },
                                  ar
                                    ? "تم تحديث معاينة الأثر دون تغيير الخدمات."
                                    : "Impact preview updated; no services changed.",
                                )
                              }
                            >
                              {ar ? "معاينة الأثر" : "Preview impact"}
                            </button>
                            {item.impactPreviewedAt && (
                              <button
                                className={styles.primary}
                                disabled={busy}
                                onClick={() =>
                                  void post(
                                    {
                                      action: "submit",
                                      submissionId: item.id,
                                      version: item.version,
                                    },
                                    ar
                                      ? "تم الإرسال للمراجعة المستقلة."
                                      : "Submitted for independent review.",
                                  )
                                }
                              >
                                {ar ? "إرسال للمراجعة" : "Submit for review"}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </ProviderGovernanceWorkspace>
  );
}
