"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../credentials/verification-lifecycle.module.css";
type Submission = {
  id: string;
  verificationKind: string;
  facilityId: string | null;
  authorityName: string;
  registrationReference: string;
  expiresAt: string;
  status: string;
  affectedProviderCount: number;
  affectedServiceCount: number;
  impactPreviewedAt: string | null;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  locations: Array<{ id: string; name: string; status: string }>;
  submissions: Submission[];
};
const initial = {
  verificationKind: "organization",
  facilityId: "",
  authorityName: "",
  registrationReference: "",
  evidenceReferences: "",
  expiresAt: "",
};
const label = (v: string) => v.replaceAll("_", " ");
export default function OrganizationVerification() {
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
      const r = await fetch("/api/provider/organization-verification", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        window.location.assign(
          "/sign-in?redirect_url=/provider/organization-verification",
        );
        return;
      }
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load verification workspace.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load verification workspace.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, message: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/provider/organization-verification", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw new Error(p.message ?? "Action failed.");
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    await post(
      {
        action: "create",
        ...draft,
        facilityId:
          draft.verificationKind === "location" ? draft.facilityId : null,
        evidenceReferences: draft.evidenceReferences
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        expiresAt: new Date(draft.expiresAt).toISOString(),
      },
      ar ? "تم حفظ مسودة التحقق الخاصة." : "Private verification draft saved.",
    );
    setDraft(initial);
  };
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={ar ? "الثقة المؤسسية والموقع" : "Organization & location trust"}
      title={
        ar
          ? "حوكمة التحقق للمؤسسة والموقع"
          : "Organization & location verification"
      }
      description={
        ar
          ? "حالات منفصلة للمؤسسة والمواقع، أدلة بإصدارات، معاينة أثر، ومراجعة مستقلة قبل تسجيل أي قرار."
          : "Separate organization and location states, versioned evidence, impact previews, and independent review before any decision is recorded."
      }
      boundaryTitle={
        ar
          ? "الموافقة سجل وليست مفتاح تشغيل"
          : "Approval is a record, not an activation switch"
      }
      boundaryDescription={
        ar
          ? "لن تتغير حالة المؤسسة أو الموقع أو مقدم الرعاية أو الخدمة ولن يتم إلغاء أي نشر تلقائياً."
          : "Organization, facility, provider, service, and publication states are never changed automatically by this workflow."
      }
      companionHref="/provider/credentials"
      companionLabel={ar ? "اعتماد مقدم الرعاية" : "Provider credentials"}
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
                  <h2>
                    {ar ? "إعداد حزمة الأدلة" : "Prepare evidence package"}
                  </h2>
                  <p>
                    {data.organization.organizationName} ·{" "}
                    {label(data.organization.role)}
                  </p>
                </div>
                <span className={styles.badge}>
                  {ar ? "مساحة خاصة" : "private workspace"}
                </span>
              </div>
              <form className={styles.form} onSubmit={create}>
                <label>
                  {ar ? "نطاق التحقق" : "Verification scope"}
                  <select
                    value={draft.verificationKind}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        verificationKind: e.target.value,
                        facilityId: "",
                      }))
                    }
                  >
                    <option value="organization">
                      {ar ? "المؤسسة" : "Organization"}
                    </option>
                    <option value="location">
                      {ar ? "الموقع" : "Location"}
                    </option>
                  </select>
                </label>
                {draft.verificationKind === "location" && (
                  <label>
                    {ar ? "الموقع" : "Location"}
                    <select
                      required
                      value={draft.facilityId}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, facilityId: e.target.value }))
                      }
                    >
                      <option value="">
                        {ar ? "اختر الموقع" : "Select location"}
                      </option>
                      {data.locations.map((x) => (
                        <option value={x.id} key={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  {ar ? "الجهة الرسمية" : "Authority"}
                  <input
                    required
                    value={draft.authorityName}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, authorityName: e.target.value }))
                    }
                  />
                </label>
                <label>
                  {ar ? "مرجع التسجيل" : "Registration reference"}
                  <input
                    required
                    value={draft.registrationReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        registrationReference: e.target.value,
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
                <label className={styles.wide}>
                  {ar
                    ? "مراجع الأدلة — مرجع لكل سطر"
                    : "Evidence references — one per line"}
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
                <h2>{ar ? "سجل التحقق" : "Verification register"}</h2>
                <span className={styles.badge}>{data.submissions.length}</span>
              </div>
              {!data.submissions.length ? (
                <div className={styles.empty}>
                  {ar ? "لا توجد حزم أدلة بعد." : "No evidence packages yet."}
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.submissions.map((item) => (
                    <article className={styles.card} key={item.id}>
                      <header>
                        <div>
                          <small>{label(item.verificationKind)}</small>
                          <h3>{item.registrationReference}</h3>
                        </div>
                        <span className={styles.badge}>
                          {label(item.status)}
                        </span>
                      </header>
                      <p>
                        {item.authorityName} ·{" "}
                        {new Date(item.expiresAt).toLocaleDateString(
                          ar ? "ar-QA" : "en-QA",
                        )}
                      </p>
                      <div className={styles.meta}>
                        <span>{item.affectedProviderCount} providers</span>
                        <span>{item.affectedServiceCount} services</span>
                        <span>revision {item.version}</span>
                        <span>automatic restriction: no</span>
                      </div>
                      <div className={styles.actions}>
                        {[
                          "draft",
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
                                    ? "تم تحديث معاينة الأثر دون تغيير السجلات."
                                    : "Impact preview updated; no records changed.",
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
