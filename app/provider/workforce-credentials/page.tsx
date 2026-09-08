"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../credentials/verification-lifecycle.module.css";
type RecordItem = {
  id: string;
  staffReference: string;
  workforceCategory: string;
  authorityName: string;
  credentialReference: string;
  scopeLabel: string;
  expiresAt: string;
  status: string;
  affectedPrivilegeCount: number;
  impactPreviewedAt: string | null;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  categories: string[];
  records: RecordItem[];
  expiryPolicy: { warningDays: number[] };
};
const initial = {
  staffReference: "",
  workforceCategory: "nurse",
  authorityName: "",
  credentialReference: "",
  scopeLabel: "",
  evidenceReferences: "",
  issuedAt: "",
  expiresAt: "",
  priorRecordId: "",
};
const label = (v: string) => v.replaceAll("_", " ");
export default function WorkforceCredentials() {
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
      const r = await fetch("/api/provider/workforce-credentials", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        location.assign(
          "/sign-in?redirect_url=/provider/workforce-credentials",
        );
        return;
      }
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load workforce credentials.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load workforce credentials.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function post(body: Record<string, unknown>, message: string) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/provider/workforce-credentials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw Error(p.message ?? "Action failed.");
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }
  async function create(e: FormEvent) {
    e.preventDefault();
    await post(
      {
        action: "create",
        ...draft,
        evidenceReferences: draft.evidenceReferences
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        issuedAt: new Date(draft.issuedAt).toISOString(),
        expiresAt: new Date(draft.expiresAt).toISOString(),
        priorRecordId: draft.priorRecordId || null,
      },
      ar
        ? "تم حفظ مسودة اعتماد الموظف."
        : "Private workforce credential draft saved.",
    );
    setDraft(initial);
  }
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={
        ar ? "قوى عاملة موثوقة بنطاق واضح" : "Trusted workforce, explicit scope"
      }
      title={
        ar ? "حوكمة اعتماد القوى العاملة" : "Workforce credential governance"
      }
      description={
        ar
          ? "اعتمادات بإصدارات للممرضين والصيادلة والفنيين وجامعي العينات والعاملين في الرعاية المنزلية مع انتهاء وإعادة تحقق ومراجعة مستقلة."
          : "Versioned credentials for nurses, pharmacists, technicians, collectors, home-care workers, and allied health staff with expiry, re-verification, and independent review."
      }
      boundaryTitle={
        ar
          ? "سجل أدلة وليس تفويضاً تشغيلياً"
          : "Evidence record, not runtime authorization"
      }
      boundaryDescription={
        ar
          ? "لا تحقق خارجي تلقائي ولا تفعيل أو تعليق أو وصول للسجلات السريرية. تستخدم مراجع موظفين غير معرفة فقط."
          : "No automatic registry lookup, activation, suspension, privilege grant, or clinical-record access. Only non-identifying staff references are used."
      }
      companionHref="/provider/clinical-privileges"
      companionLabel={ar ? "الصلاحيات السريرية" : "Clinical privileges"}
    >
      <div className={styles.content}>
        {notice && <div className={styles.notice}>{notice}</div>}
        {error && (
          <div className={styles.error} role="alert">
            {error}
            <button type="button" onClick={() => void load()}>
              Retry
            </button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>
                    {ar ? "حزمة اعتماد موظف" : "Workforce credential package"}
                  </h2>
                  <p>
                    {data.organization.organizationName} ·{" "}
                    {label(data.organization.role)}
                  </p>
                </div>
                <span className={styles.badge}>
                  {ar ? "مسودة خاصة" : "private draft"}
                </span>
              </div>
              <form className={styles.form} onSubmit={create}>
                <label>
                  {ar
                    ? "مرجع موظف غير معرف"
                    : "Non-identifying staff reference"}
                  <input
                    required
                    pattern="[^@+\s]+"
                    minLength={4}
                    value={draft.staffReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        staffReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {ar ? "فئة القوى العاملة" : "Workforce category"}
                  <select
                    value={draft.workforceCategory}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        workforceCategory: e.target.value,
                      }))
                    }
                  >
                    {data.categories.map((x) => (
                      <option value={x} key={x}>
                        {label(x)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {ar ? "الجهة" : "Authority"}
                  <input
                    required
                    value={draft.authorityName}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, authorityName: e.target.value }))
                    }
                  />
                </label>
                <label>
                  {ar ? "مرجع الاعتماد" : "Credential reference"}
                  <input
                    required
                    value={draft.credentialReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        credentialReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label className={styles.wide}>
                  {ar ? "وصف النطاق" : "Scope label"}
                  <input
                    required
                    value={draft.scopeLabel}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, scopeLabel: e.target.value }))
                    }
                  />
                </label>
                <label>
                  {ar ? "تاريخ الإصدار" : "Issued date"}
                  <input
                    required
                    type="date"
                    value={draft.issuedAt}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, issuedAt: e.target.value }))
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
                  {ar ? "إعادة تحقق من سجل" : "Re-verify prior record"}
                  <select
                    value={draft.priorRecordId}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, priorRecordId: e.target.value }))
                    }
                  >
                    <option value="">New credential</option>
                    {data.records
                      .filter((x) =>
                        [
                          "approved_recorded",
                          "suspended_recorded",
                          "revoked_recorded",
                        ].includes(x.status),
                      )
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.staffReference} · {x.credentialReference}
                        </option>
                      ))}
                  </select>
                </label>
                <label className={styles.wide}>
                  {ar
                    ? "مراجع الأدلة — واحد لكل سطر"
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
                <div>
                  <h2>{ar ? "سجل الاعتمادات" : "Credential register"}</h2>
                  <p>
                    {ar
                      ? `مراجعة يدوية قبل ${data.expiryPolicy.warningDays.join("، ")} يوماً`
                      : `Manual review at ${data.expiryPolicy.warningDays.join(", ")} days`}
                  </p>
                </div>
                <span className={styles.badge}>{data.records.length}</span>
              </div>
              {!data.records.length ? (
                <div className={styles.empty}>
                  {ar
                    ? "لا توجد سجلات بعد."
                    : "No workforce credential records yet."}
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.records.map((item) => (
                    <article className={styles.card} key={item.id}>
                      <header>
                        <div>
                          <small>
                            {item.staffReference} ·{" "}
                            {label(item.workforceCategory)}
                          </small>
                          <h3>{item.scopeLabel}</h3>
                        </div>
                        <span className={styles.badge}>
                          {label(item.status)}
                        </span>
                      </header>
                      <p>
                        {item.authorityName} · {item.credentialReference}
                      </p>
                      <div className={styles.meta}>
                        <span>
                          expires{" "}
                          {new Date(item.expiresAt).toLocaleDateString()}
                        </span>
                        <span>{item.affectedPrivilegeCount} privilege(s)</span>
                        <span>revision {item.version}</span>
                        <span>runtime changed: no</span>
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
                              type="button"
                              className={styles.secondary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "preview",
                                    recordId: item.id,
                                    version: item.version,
                                  },
                                  "Impact preview recorded; no privilege changed.",
                                )
                              }
                            >
                              Preview impact
                            </button>
                            {item.impactPreviewedAt && (
                              <button
                                type="button"
                                className={styles.primary}
                                disabled={busy}
                                onClick={() =>
                                  void post(
                                    {
                                      action: "submit",
                                      recordId: item.id,
                                      version: item.version,
                                    },
                                    "Submitted for independent review.",
                                  )
                                }
                              >
                                Submit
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
