"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../credentials/verification-lifecycle.module.css";
type Credential = {
  id: string;
  staffReference: string;
  workforceCategory: string;
  scopeLabel: string;
  expiresAt: string;
};
type Proposal = {
  id: string;
  workforceCredentialId: string;
  facilityId: string | null;
  privilegeCode: string;
  serviceScopeJson: string;
  supervisionLevel: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  credentials: Credential[];
  proposals: Proposal[];
  locations: Array<{ id: string; name: string }>;
  supervision: string[];
};
const initial = {
  workforceCredentialId: "",
  facilityId: "",
  privilegeCode: "",
  serviceScope: "",
  supervisionLevel: "direct_supervision",
  effectiveFrom: "",
  effectiveTo: "",
};
const label = (v: string) => v.replaceAll("_", " ");
export default function ClinicalPrivileges() {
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
      const r = await fetch("/api/provider/clinical-privileges", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        location.assign("/sign-in?redirect_url=/provider/clinical-privileges");
        return;
      }
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load clinical privileges.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load clinical privileges.",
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
      const r = await fetch("/api/provider/clinical-privileges", {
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
        facilityId: draft.facilityId || null,
        serviceScope: draft.serviceScope
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        effectiveFrom: new Date(draft.effectiveFrom).toISOString(),
        effectiveTo: new Date(draft.effectiveTo).toISOString(),
      },
      ar ? "تم حفظ مسودة الصلاحية." : "Clinical privilege draft saved.",
    );
    setDraft(initial);
  }
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={
        ar ? "تفويض محدود وقابل للإلغاء" : "Bounded, revocable delegation"
      }
      title={ar ? "حوكمة الصلاحيات السريرية" : "Delegated clinical privileges"}
      description={
        ar
          ? "اقتراحات صلاحية مرتبطة باعتماد معتمد وموقع وخدمات ومستوى إشراف وفترة فعالة واضحة."
          : "Privilege proposals bound to an approved credential, location, service scope, supervision level, and explicit effective period."
      }
      boundaryTitle={
        ar ? "لا يمنح هذا المسار وصولاً" : "This workflow grants no access"
      }
      boundaryDescription={
        ar
          ? "تسجيل الموافقة لا يغير دور المستخدم ولا يمنح الوصول لسجل المريض. التنفيذ التشغيلي منفصل ومعطل حالياً."
          : "Recorded approval never changes a user role or grants patient-record access. Operational fulfilment is separate and currently disabled."
      }
      companionHref="/provider/workforce-credentials"
      companionLabel={ar ? "اعتماد القوى العاملة" : "Workforce credentials"}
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
                  <h2>{ar ? "اقتراح صلاحية" : "Privilege proposal"}</h2>
                  <p>
                    {data.organization.organizationName} ·{" "}
                    {label(data.organization.role)}
                  </p>
                </div>
                <span className={styles.badge}>
                  {data.credentials.length} eligible credentials
                </span>
              </div>
              {!data.credentials.length ? (
                <div className={styles.empty}>
                  {ar
                    ? "يجب اعتماد سجل قوى عاملة حالي أولاً."
                    : "An approved current workforce credential is required first."}
                </div>
              ) : (
                <form className={styles.form} onSubmit={create}>
                  <label className={styles.wide}>
                    {ar ? "اعتماد القوى العاملة" : "Workforce credential"}
                    <select
                      required
                      value={draft.workforceCredentialId}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          workforceCredentialId: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select credential</option>
                      {data.credentials.map((x) => (
                        <option value={x.id} key={x.id}>
                          {x.staffReference} · {label(x.workforceCategory)} ·{" "}
                          {x.scopeLabel}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {ar ? "رمز الصلاحية" : "Privilege code"}
                    <input
                      required
                      minLength={3}
                      value={draft.privilegeCode}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          privilegeCode: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "الموقع" : "Location scope"}
                    <select
                      value={draft.facilityId}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, facilityId: e.target.value }))
                      }
                    >
                      <option value="">
                        All approved organization locations
                      </option>
                      {data.locations.map((x) => (
                        <option value={x.id} key={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {ar ? "مستوى الإشراف" : "Supervision level"}
                    <select
                      value={draft.supervisionLevel}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          supervisionLevel: e.target.value,
                        }))
                      }
                    >
                      {data.supervision.map((x) => (
                        <option value={x} key={x}>
                          {label(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {ar ? "بداية النفاذ" : "Effective from"}
                    <input
                      required
                      type="date"
                      value={draft.effectiveFrom}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          effectiveFrom: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "نهاية النفاذ" : "Effective to"}
                    <input
                      required
                      type="date"
                      value={draft.effectiveTo}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, effectiveTo: e.target.value }))
                      }
                    />
                  </label>
                  <label className={styles.wide}>
                    {ar
                      ? "نطاقات الخدمة — واحد لكل سطر"
                      : "Service scopes — one per line"}
                    <textarea
                      required
                      rows={4}
                      value={draft.serviceScope}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          serviceScope: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <button className={styles.primary} disabled={busy}>
                    {ar ? "حفظ مسودة خاصة" : "Save private draft"}
                  </button>
                </form>
              )}
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل الصلاحيات" : "Privilege register"}</h2>
                <span className={styles.badge}>{data.proposals.length}</span>
              </div>
              {!data.proposals.length ? (
                <div className={styles.empty}>
                  {ar ? "لا توجد مقترحات بعد." : "No privilege proposals yet."}
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.proposals.map((item) => (
                    <article className={styles.card} key={item.id}>
                      <header>
                        <div>
                          <small>{label(item.supervisionLevel)}</small>
                          <h3>{label(item.privilegeCode)}</h3>
                        </div>
                        <span className={styles.badge}>
                          {label(item.status)}
                        </span>
                      </header>
                      <p>{JSON.parse(item.serviceScopeJson).join(" · ")}</p>
                      <div className={styles.meta}>
                        <span>
                          {new Date(item.effectiveFrom).toLocaleDateString()} →{" "}
                          {new Date(item.effectiveTo).toLocaleDateString()}
                        </span>
                        <span>revision {item.version}</span>
                        <span>role granted: no</span>
                        <span>record access: no</span>
                      </div>
                      {["draft", "returned"].includes(item.status) && (
                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "submit",
                                  proposalId: item.id,
                                  version: item.version,
                                },
                                "Submitted for independent review.",
                              )
                            }
                          >
                            Submit for review
                          </button>
                        </div>
                      )}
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
