"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../credentials/verification-lifecycle.module.css";
type Plan = {
  id: string;
  providerId: string;
  leaveType: string;
  reasonCode: string;
  startsAt: string;
  endsAt: string;
  affectedAppointmentCount: number;
  impactPreviewedAt: string | null;
  status: string;
  preparedByUserId: string;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  providers: Array<{ id: string; displayName: string; specialty: string }>;
  plans: Plan[];
};
const label = (v: string) => v.replaceAll("_", " ");
export default function LeavePlanning() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/provider/leave-planning", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        location.assign("/sign-in?redirect_url=/provider/leave-planning");
        return;
      }
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load leave planning.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load leave planning.",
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
      const r = await fetch("/api/provider/leave-planning", {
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
        providerId: f.get("providerId"),
        leaveType: f.get("leaveType"),
        reasonCode: f.get("reasonCode"),
        startsAt: new Date(String(f.get("startsAt"))).toISOString(),
        endsAt: new Date(String(f.get("endsAt"))).toISOString(),
      },
      "Private leave draft saved.",
    );
    e.currentTarget.reset();
  }
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={ar ? "خطط قبل التأثير على المرضى" : "Plan before patient impact"}
      title={
        ar ? "تخطيط إجازة مقدم الرعاية" : "Provider leave & coverage planning"
      }
      description={
        ar
          ? "سجل نافذة الإجازة، عاين المواعيد المتأثرة، واحصل على مراجعة مستقلة قبل إعداد تغطية بديلة."
          : "Record a leave window, preview affected appointments, and obtain independent review before preparing substitute coverage."
      }
      boundaryTitle={ar ? "لا تغيير تلقائي" : "No automatic changes"}
      boundaryDescription={
        ar
          ? "لا تعيد كيفايا تعيين المواعيد أو تعدل الجداول أو ترسل إشعارات من هذه المساحة."
          : "Qivaya does not reassign appointments, mutate schedules, or send notifications from this workspace."
      }
      companionHref="/provider/coverage-assignments"
      companionLabel={ar ? "تغطية البديل" : "Substitute coverage"}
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
                  <h2>{ar ? "مسودة إجازة" : "Leave plan draft"}</h2>
                  <p>
                    {data.organization.organizationName} ·{" "}
                    {label(data.organization.role)}
                  </p>
                </div>
              </div>
              <form className={styles.form} onSubmit={create}>
                <label>
                  {ar ? "مقدم الرعاية" : "Provider"}
                  <select name="providerId" required>
                    <option value="">Select provider</option>
                    {data.providers.map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.displayName} · {x.specialty}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {ar ? "نوع الإجازة" : "Leave type"}
                  <select name="leaveType">
                    <option value="planned_leave">Planned leave</option>
                    <option value="training">Training</option>
                    <option value="temporary_unavailability">
                      Temporary unavailability
                    </option>
                  </select>
                </label>
                <label>
                  {ar ? "رمز السبب" : "Reason code"}
                  <input
                    name="reasonCode"
                    required
                    defaultValue="planned_absence"
                  />
                </label>
                <label>
                  {ar ? "البداية" : "Starts"}
                  <input name="startsAt" type="datetime-local" required />
                </label>
                <label>
                  {ar ? "النهاية" : "Ends"}
                  <input name="endsAt" type="datetime-local" required />
                </label>
                <button className={styles.primary} disabled={busy}>
                  {ar ? "حفظ مسودة" : "Save private draft"}
                </button>
              </form>
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل الإجازات" : "Leave plan register"}</h2>
                <span className={styles.badge}>{data.plans.length}</span>
              </div>
              {!data.plans.length ? (
                <div className={styles.empty}>No leave plans</div>
              ) : (
                <div className={styles.cards}>
                  {data.plans.map((item) => (
                    <article className={styles.card} key={item.id}>
                      <header>
                        <div>
                          <small>{label(item.leaveType)}</small>
                          <h3>
                            {new Date(item.startsAt).toLocaleString()} →{" "}
                            {new Date(item.endsAt).toLocaleString()}
                          </h3>
                        </div>
                        <span className={styles.badge}>
                          {label(item.status)}
                        </span>
                      </header>
                      <div className={styles.meta}>
                        <span>
                          {item.affectedAppointmentCount} affected appointments
                        </span>
                        <span>revision {item.version}</span>
                        <span>appointments changed: 0</span>
                      </div>
                      <div className={styles.actions}>
                        {["draft", "returned"].includes(item.status) && (
                          <>
                            <button
                              type="button"
                              className={styles.secondary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "preview",
                                    planId: item.id,
                                    version: item.version,
                                  },
                                  "Impact preview updated; no appointments changed.",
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
                                      planId: item.id,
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
                        {item.status === "pending_review" && (
                          <>
                            <button
                              type="button"
                              className={styles.primary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "review",
                                    decision: "approve",
                                    reasonCode: "impact_reviewed",
                                    planId: item.id,
                                    version: item.version,
                                  },
                                  "Approval recorded; no schedule changed.",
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
                                    action: "review",
                                    decision: "return",
                                    reasonCode: "revision_required",
                                    planId: item.id,
                                    version: item.version,
                                  },
                                  "Returned for revision.",
                                )
                              }
                            >
                              Return
                            </button>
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
