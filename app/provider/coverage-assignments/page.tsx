"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../credentials/verification-lifecycle.module.css";
type Leave = {
  id: string;
  providerId: string;
  startsAt: string;
  endsAt: string;
  affectedAppointmentCount: number;
};
type Assignment = {
  id: string;
  leavePlanId: string;
  replacementProviderId: string;
  serviceScopesJson: string;
  handoverReference: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  leaves: Leave[];
  assignments: Assignment[];
  providers: Array<{ id: string; displayName: string; specialty: string }>;
  locations: Array<{ id: string; name: string }>;
};
const label = (v: string) => v.replaceAll("_", " ");
export default function CoverageAssignments() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/provider/coverage-assignments", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        location.assign("/sign-in?redirect_url=/provider/coverage-assignments");
        return;
      }
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load coverage assignments.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load coverage assignments.",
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
      const r = await fetch("/api/provider/coverage-assignments", {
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
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await post(
      {
        action: "create",
        leavePlanId: f.get("leavePlanId"),
        replacementProviderId: f.get("replacementProviderId"),
        facilityId: f.get("facilityId") || null,
        serviceScopes: String(f.get("serviceScopes"))
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        handoverReference: f.get("handoverReference"),
        effectiveFrom: new Date(String(f.get("effectiveFrom"))).toISOString(),
        effectiveTo: new Date(String(f.get("effectiveTo"))).toISOString(),
      },
      "Private substitute assignment draft saved.",
    );
    e.currentTarget.reset();
  }
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={
        ar ? "بديل متحقق ونطاق مطابق" : "Verified substitute, matched scope"
      }
      title={
        ar
          ? "حوكمة البديل والتغطية"
          : "Locum & substitute assignment governance"
      }
      description={
        ar
          ? "اربط التغطية بإجازة معتمدة وبديل متحقق بنفس التخصص واعتماد ساري وموقع وخدمة وتسليم مرجعي."
          : "Bind coverage to approved leave, a different verified provider with matching specialty and current credentials, location and service scope, and reference-only handover evidence."
      }
      boundaryTitle={
        ar
          ? "لا إعادة تعيين أو بيانات سريرية"
          : "No reassignment or clinical content"
      }
      boundaryDescription={
        ar
          ? "لا ينشئ الاعتماد تعييناً تشغيلياً ولا ينقل موعداً أو سجلاً؛ مرجع التسليم لا يحتوي محتوى سريرياً."
          : "Approval creates no runtime assignment and transfers no appointment or record; the handover reference contains no clinical content."
      }
      companionHref="/provider/leave-planning"
      companionLabel={ar ? "تخطيط الإجازة" : "Leave planning"}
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
                <h2>{ar ? "مسودة تغطية" : "Coverage assignment draft"}</h2>
                <span className={styles.badge}>
                  {data.organization.organizationName}
                </span>
              </div>
              {!data.leaves.length ? (
                <div className={styles.empty}>
                  An approved leave plan is required first.
                </div>
              ) : (
                <form className={styles.form} onSubmit={create}>
                  <label className={styles.wide}>
                    Approved leave
                    <select name="leavePlanId" required>
                      <option value="">Select leave</option>
                      {data.leaves.map((x) => (
                        <option value={x.id} key={x.id}>
                          {new Date(x.startsAt).toLocaleDateString()} →{" "}
                          {new Date(x.endsAt).toLocaleDateString()} ·{" "}
                          {x.affectedAppointmentCount} appointments
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Verified replacement
                    <select name="replacementProviderId" required>
                      <option value="">Select provider</option>
                      {data.providers.map((x) => (
                        <option value={x.id} key={x.id}>
                          {x.displayName} · {x.specialty}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Location scope
                    <select name="facilityId">
                      <option value="">All approved locations</option>
                      {data.locations.map((x) => (
                        <option value={x.id} key={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Effective from
                    <input
                      name="effectiveFrom"
                      type="datetime-local"
                      required
                    />
                  </label>
                  <label>
                    Effective to
                    <input name="effectiveTo" type="datetime-local" required />
                  </label>
                  <label className={styles.wide}>
                    Reference-only handover evidence
                    <input name="handoverReference" minLength={4} required />
                  </label>
                  <label className={styles.wide}>
                    Service scope codes — one per line
                    <textarea name="serviceScopes" rows={4} required />
                  </label>
                  <button className={styles.primary} disabled={busy}>
                    Save private draft
                  </button>
                </form>
              )}
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل التغطية" : "Coverage register"}</h2>
                <span className={styles.badge}>{data.assignments.length}</span>
              </div>
              {!data.assignments.length ? (
                <div className={styles.empty}>No assignments</div>
              ) : (
                <div className={styles.cards}>
                  {data.assignments.map((item) => (
                    <article className={styles.card} key={item.id}>
                      <header>
                        <div>
                          <small>{item.handoverReference}</small>
                          <h3>
                            {JSON.parse(item.serviceScopesJson).join(" · ")}
                          </h3>
                        </div>
                        <span className={styles.badge}>
                          {label(item.status)}
                        </span>
                      </header>
                      <div className={styles.meta}>
                        <span>
                          {new Date(item.effectiveFrom).toLocaleString()} →{" "}
                          {new Date(item.effectiveTo).toLocaleString()}
                        </span>
                        <span>runtime assignment: no</span>
                        <span>appointments changed: 0</span>
                      </div>
                      <div className={styles.actions}>
                        {["draft", "returned"].includes(item.status) && (
                          <button
                            type="button"
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "submit",
                                  assignmentId: item.id,
                                  version: item.version,
                                },
                                "Submitted for independent review.",
                              )
                            }
                          >
                            Submit
                          </button>
                        )}
                        {item.status === "pending_review" && (
                          <>
                            <button
                              type="button"
                              className={styles.primary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "approve",
                                    assignmentId: item.id,
                                    version: item.version,
                                    reasonCode:
                                      "credential_scope_handover_reviewed",
                                  },
                                  "Approval recorded; no runtime assignment created.",
                                )
                              }
                            >
                              Approve as checker
                            </button>
                            <button
                              type="button"
                              className={styles.secondary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "return",
                                    assignmentId: item.id,
                                    version: item.version,
                                    reasonCode: "revision_required",
                                  },
                                  "Returned for revision.",
                                )
                              }
                            >
                              Return
                            </button>
                          </>
                        )}
                        {item.status === "approved_recorded" && (
                          <button
                            type="button"
                            className={styles.danger}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "revoke",
                                  assignmentId: item.id,
                                  version: item.version,
                                  reasonCode: "coverage_withdrawn",
                                },
                                "Revocation recorded.",
                              )
                            }
                          >
                            Record revocation
                          </button>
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
