"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import ProviderGovernanceWorkspace from "@/app/components/ProviderGovernanceWorkspace";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../team-access/provider-operations.module.css";
type Rule = {
  id: string;
  serviceLocationId: string;
  timezone: string;
  weeklyRulesJson: string;
  bookingHorizonDays: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  capacity: number;
  confirmationMode: string;
  impactAppointmentCount: number;
  impactPreviewedAt: string | null;
  status: string;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  locations: Array<{
    id: string;
    mode: string;
    feeQar: number;
    slotDurationMinutes: number;
  }>;
  rules: Rule[];
  rehearsals: Array<{
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const initial = {
  serviceLocationId: "",
  weekday: "1",
  start: "09:00",
  end: "17:00",
  bookingHorizonDays: "60",
  bufferBeforeMinutes: "0",
  bufferAfterMinutes: "10",
  capacity: "1",
  confirmationMode: "instant",
};
const label = (v: string) => v.replaceAll("_", " ");
const minute = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
};
export default function SchedulingRules() {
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
      const r = await fetch("/api/provider/schedule-rules", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load scheduling rules.");
      setData(p.data);
      setDraft((v) => ({
        ...v,
        serviceLocationId:
          v.serviceLocationId || p.data?.locations[0]?.id || "",
      }));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load scheduling rules.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/provider/schedule-rules", {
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
        serviceLocationId: draft.serviceLocationId,
        timezone: "Asia/Qatar",
        weeklyRules: [
          {
            weekday: Number(draft.weekday),
            startMinute: minute(draft.start),
            endMinute: minute(draft.end),
          },
        ],
        exceptions: [],
        bookingHorizonDays: Number(draft.bookingHorizonDays),
        bufferBeforeMinutes: Number(draft.bufferBeforeMinutes),
        bufferAfterMinutes: Number(draft.bufferAfterMinutes),
        capacity: Number(draft.capacity),
        confirmationMode: draft.confirmationMode,
      },
      "Private scheduling draft saved.",
    );
  };
  return (
    <ProviderGovernanceWorkspace
      arabic={ar}
      eyebrow={
        ar ? "عاين الأثر قبل الالتزام" : "Preview impact before commitment"
      }
      title={ar ? "قواعد الجدولة والأثر" : "Scheduling rules & impact"}
      description={
        ar
          ? "ساعات متكررة وهوامش وسعة وأفق حجز مع معاينة للمواعيد المتأثرة قبل المراجعة المستقلة."
          : "Recurring hours, buffers, capacity, and booking horizon with an affected-appointment preview before independent review."
      }
      boundaryTitle={ar ? "حدود واضحة" : "Explicit boundary"}
      boundaryDescription={
        ar
          ? "الموافقة تسجل الدليل فقط؛ لا تنشر فتحات ولا تغير مواعيد ولا تكتب لتقويم خارجي."
          : "Approval records evidence only: it does not publish slots, modify appointments, or write to an external calendar."
      }
      companionHref="/provider/team-access"
      companionLabel={ar ? "وصول الفريق" : "Team access"}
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
                  <span className={styles.eyebrow}>rule authoring</span>
                  <h2>{ar ? "مسودة قاعدة جدول" : "Draft a scheduling rule"}</h2>
                </div>
                <span className={styles.role}>{data.organization.role}</span>
              </div>
              {!data.locations.length ? (
                <div className={styles.empty}>
                  {ar
                    ? "لا توجد مواقع خدمة نشطة ضمن مؤسستك."
                    : "No active service locations are available for your organization."}
                </div>
              ) : (
                <form className={styles.form} onSubmit={create}>
                  <label className={styles.wide}>
                    {ar ? "موقع الخدمة" : "Service location"}
                    <select
                      value={draft.serviceLocationId}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          serviceLocationId: e.target.value,
                        }))
                      }
                    >
                      {data.locations.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.mode} · QAR {x.feeQar} · {x.slotDurationMinutes}{" "}
                          min
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className={`${styles.week} ${styles.wide}`}>
                    <label>
                      {ar ? "اليوم" : "Weekday"}
                      <select
                        value={draft.weekday}
                        onChange={(e) =>
                          setDraft((v) => ({ ...v, weekday: e.target.value }))
                        }
                      >
                        {[0, 1, 2, 3, 4, 5, 6].map((x) => (
                          <option key={x} value={x}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {ar ? "البدء" : "Start"}
                      <input
                        type="time"
                        required
                        value={draft.start}
                        onChange={(e) =>
                          setDraft((v) => ({ ...v, start: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      {ar ? "النهاية" : "End"}
                      <input
                        type="time"
                        required
                        value={draft.end}
                        onChange={(e) =>
                          setDraft((v) => ({ ...v, end: e.target.value }))
                        }
                      />
                    </label>
                  </div>
                  <label>
                    {ar ? "أفق الحجز بالأيام" : "Booking horizon days"}
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={draft.bookingHorizonDays}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          bookingHorizonDays: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "الهامش قبل الموعد" : "Buffer before"}
                    <input
                      type="number"
                      min="0"
                      max="180"
                      value={draft.bufferBeforeMinutes}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          bufferBeforeMinutes: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "الهامش بعد الموعد" : "Buffer after"}
                    <input
                      type="number"
                      min="0"
                      max="180"
                      value={draft.bufferAfterMinutes}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          bufferAfterMinutes: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "السعة الصريحة" : "Explicit capacity"}
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={draft.capacity}
                      onChange={(e) =>
                        setDraft((v) => ({ ...v, capacity: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    {ar ? "نمط التأكيد" : "Confirmation mode"}
                    <select
                      value={draft.confirmationMode}
                      onChange={(e) =>
                        setDraft((v) => ({
                          ...v,
                          confirmationMode: e.target.value,
                        }))
                      }
                    >
                      <option value="instant">instant</option>
                      <option value="approval_required">
                        approval required
                      </option>
                    </select>
                  </label>
                  <button className={styles.primary} disabled={busy}>
                    {ar ? "حفظ مسودة" : "Save private draft"}
                  </button>
                </form>
              )}
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل القواعد" : "Rule-set register"}</h2>
                <span className={styles.role}>{data.rules.length}</span>
              </div>
              {!data.rules.length ? (
                <div className={styles.empty}>
                  {ar ? "لا توجد قواعد بعد." : "No scheduling rules yet."}
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.rules.map((r) => (
                    <article className={styles.card} key={r.id}>
                      <header>
                        <div>
                          <small>{r.serviceLocationId}</small>
                          <h3>{label(r.confirmationMode)}</h3>
                        </div>
                        <span className={styles.role}>{label(r.status)}</span>
                      </header>
                      <p>
                        {r.bookingHorizonDays} days · buffers{" "}
                        {r.bufferBeforeMinutes}/{r.bufferAfterMinutes} min ·
                        capacity {r.capacity}
                      </p>
                      <div className={styles.meta}>
                        <span>revision {r.version}</span>
                        <span>
                          impact: {r.impactAppointmentCount} appointment(s)
                        </span>
                        <span>slots published: 0</span>
                        <span>appointments changed: 0</span>
                      </div>
                      <div className={styles.actions}>
                        {["draft", "returned"].includes(r.status) && (
                          <button
                            className={styles.secondary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "preview",
                                  ruleSetId: r.id,
                                  version: r.version,
                                },
                                "Impact preview refreshed without changing appointments.",
                              )
                            }
                          >
                            Preview impact
                          </button>
                        )}
                        {["draft", "returned"].includes(r.status) &&
                          r.impactPreviewedAt && (
                            <button
                              className={styles.primary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "submit",
                                    ruleSetId: r.id,
                                    version: r.version,
                                  },
                                  "Submitted for independent review.",
                                )
                              }
                            >
                              Submit
                            </button>
                          )}
                        {r.status === "pending_review" && (
                          <>
                            <button
                              className={styles.primary}
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  {
                                    action: "review",
                                    decision: "approve",
                                    ruleSetId: r.id,
                                    version: r.version,
                                  },
                                  "Approval recorded without publishing slots.",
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
                                    reasonCode: "schedule_revision",
                                    ruleSetId: r.id,
                                    version: r.version,
                                  },
                                  "Returned to author.",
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
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>
                    {ar ? "اختبار بلا آثار" : "Zero-side-effect rehearsal"}
                  </h2>
                  <p className={styles.muted}>
                    28 synthetic overlap, exception, buffer, horizon, and
                    approval scenarios.
                  </p>
                </div>
                <button
                  className={styles.primary}
                  disabled={busy}
                  onClick={() =>
                    void post(
                      { action: "rehearse" },
                      "28-scenario rehearsal passed.",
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
