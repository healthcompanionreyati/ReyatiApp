"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "./provider-operations.module.css";
type Proposal = {
  id: string;
  subjectReference: string;
  requestedRole: string;
  locationScopesJson: string;
  purposeCode: string;
  status: string;
  version: number;
  preparedByUserId: string;
  expiresAt: string | null;
};
type Data = {
  organization: { organizationName: string; role: string };
  roles: string[];
  proposals: Proposal[];
  members: Array<{ userId: string; role: string; status: string }>;
  rehearsals: Array<{
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const initial = {
  subjectReference: "",
  requestedRole: "scheduler",
  locationScopes: "",
  purposeCode: "care_operations",
  expiresAt: "",
};
const label = (v: string) => v.replaceAll("_", " ");
export default function TeamAccess() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [draft, setDraft] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/provider/team-access", { cache: "no-store" }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load team access.");
      setData(p.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load team access.");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/provider/team-access", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw new Error(p.message ?? "Action failed.");
      setMessage(ok);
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
        locationScopes: draft.locationScopes
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
        expiresAt: draft.expiresAt
          ? new Date(draft.expiresAt).toISOString()
          : null,
      },
      "Private access proposal saved.",
    );
    setDraft(initial);
  };
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={
        ar ? "أقل صلاحية، دليل كامل" : "Least privilege, complete evidence"
      }
      title={ar ? "الفريق وحوكمة الوصول" : "Team & access governance"}
      description={
        ar
          ? "مسودات وصول محددة بالدور والموقع مع مراجعة مستقلة وسجل لا يغيّر العضويات التشغيلية تلقائياً."
          : "Role- and location-scoped access proposals with independent review and an immutable record. Approval never silently changes runtime membership."
      }
      boundaryTitle={ar ? "حدود التشغيل" : "Operational boundary"}
      boundaryDescription={
        ar
          ? "لا إرسال دعوات ولا تغيير أدوار تلقائي. يلزم تنفيذ منفصل موثق بعد الموافقة."
          : "No invitation delivery or automatic role mutation. An approved record requires a separate authenticated fulfilment step."
      }
      companionHref="/provider/schedule-rules"
      companionLabel={ar ? "قواعد الجدولة" : "Scheduling rules"}
    >
      <div className={styles.content}>
        {message && <div className={styles.message}>{message}</div>}
        {error && (
          <div className={styles.error} role="alert">
            {error}
            <button onClick={() => void load()}>Retry</button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <span className={styles.eyebrow}>maker workspace</span>
                  <h2>{ar ? "اقتراح وصول موظف" : "Propose staff access"}</h2>
                </div>
                <span className={styles.role}>{data.organization.role}</span>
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
                    maxLength={80}
                    value={draft.subjectReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        subjectReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {ar ? "الدور المطلوب" : "Requested role"}
                  <select
                    value={draft.requestedRole}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, requestedRole: e.target.value }))
                    }
                  >
                    {data.roles.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {ar
                    ? "نطاقات الموقع، مفصولة بفواصل"
                    : "Location scopes, comma-separated"}
                  <input
                    value={draft.locationScopes}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        locationScopes: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  {ar ? "رمز الغرض" : "Purpose code"}
                  <input
                    required
                    value={draft.purposeCode}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, purposeCode: e.target.value }))
                    }
                  />
                </label>
                <label>
                  {ar ? "انتهاء اختياري" : "Optional expiry"}
                  <input
                    type="datetime-local"
                    value={draft.expiresAt}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, expiresAt: e.target.value }))
                    }
                  />
                </label>
                <button className={styles.primary} disabled={busy}>
                  {ar ? "حفظ مسودة" : "Save private draft"}
                </button>
              </form>
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل المقترحات" : "Proposal register"}</h2>
                <span className={styles.role}>{data.proposals.length}</span>
              </div>
              {!data.proposals.length ? (
                <div className={styles.empty}>
                  {ar ? "لا توجد مقترحات بعد." : "No access proposals yet."}
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.proposals.map((p) => (
                    <article className={styles.card} key={p.id}>
                      <header>
                        <div>
                          <small>{p.subjectReference}</small>
                          <h3>{label(p.requestedRole)}</h3>
                        </div>
                        <span className={styles.role}>{label(p.status)}</span>
                      </header>
                      <p>
                        {label(p.purposeCode)} ·{" "}
                        {JSON.parse(p.locationScopesJson).length || "all"}{" "}
                        location scope(s)
                      </p>
                      <div className={styles.meta}>
                        <span>revision {p.version}</span>
                        <span>runtime changed: no</span>
                        <span>invitation sent: no</span>
                      </div>
                      <div className={styles.actions}>
                        {["draft", "returned"].includes(p.status) && (
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "submit",
                                  proposalId: p.id,
                                  version: p.version,
                                },
                                "Submitted for independent review.",
                              )
                            }
                          >
                            Submit
                          </button>
                        )}
                        {p.status === "pending_review" && (
                          <>
                            <button
                              className={styles.primary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "review",
                                    decision: "approve",
                                    proposalId: p.id,
                                    version: p.version,
                                  },
                                  "Approval recorded without runtime mutation.",
                                )
                              }
                            >
                              Approve as checker
                            </button>
                            <button
                              className={styles.secondary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "review",
                                    decision: "return",
                                    reasonCode: "scope_revision",
                                    proposalId: p.id,
                                    version: p.version,
                                  },
                                  "Returned to author.",
                                )
                              }
                            >
                              Return
                            </button>
                          </>
                        )}
                        {p.status === "approved_recorded" && (
                          <button
                            className={styles.danger}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "suspend",
                                  reasonCode: "access_review",
                                  proposalId: p.id,
                                  version: p.version,
                                },
                                "Approval record suspended.",
                              )
                            }
                          >
                            Suspend record
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>{ar ? "ضمان اصطناعي" : "Synthetic assurance"}</h2>
                  <p className={styles.muted}>
                    24 scenarios, zero invitations, role changes, or external
                    requests.
                  </p>
                </div>
                <button
                  className={styles.primary}
                  disabled={busy}
                  onClick={() =>
                    void post(
                      { action: "rehearse" },
                      "24-scenario rehearsal passed.",
                    )
                  }
                >
                  Run rehearsal
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </ProviderGovernanceWorkspace>
  );
}
