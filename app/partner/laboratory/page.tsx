"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
type Order = {
  id: string;
  patientName: string;
  tests: string[];
  clinicalContext: string;
  priority: string;
  status: string;
  version: number;
  scheduledAt: string | null;
};
type Data = {
  partner: { organizationName: string };
  orders: Order[];
  urgentProtocol: string;
  minimumNecessary: boolean;
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/partner/laboratory", {
    cache: "no-store",
    ...init,
  });
  const p = await r.json();
  if (r.status === 401) {
    location.assign("/sign-in?redirect_url=/partner/laboratory");
    throw new Error("Sign in required");
  }
  if (!r.ok)
    throw new Error(p.message || p.error || "Laboratory workspace unavailable");
  return p.data;
}
export default function PartnerLaboratory() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api()
        .then(setData)
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);
  async function act(
    o: Order,
    action: string,
    extra: Record<string, unknown> = {},
  ) {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: o.id,
          version: o.version,
          action,
          ...extra,
        }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update order");
    } finally {
      setBusy(false);
    }
  }
  async function complete(e: FormEvent<HTMLFormElement>, o: Order) {
    e.preventDefault();
    const v = new FormData(e.currentTarget);
    await act(o, "complete", {
      summaryLabel: v.get("summary"),
      resultText: v.get("result"),
      abnormalFlag: v.get("flag"),
      urgent: v.get("urgent") === "on",
      partnerProtocolConfirmed: v.get("protocol") === "on",
      syntheticDemoConfirmed: v.get("synthetic") === "on",
    });
  }
  return (
    <OperationsWorkspace
      role="partner"
      title="Controlled fulfilment, minimum necessary."
      description={[
        data?.partner.organizationName || "Authorized laboratory",
        " can accept, reject, clarify, schedule, and complete orders. No LIS connection or real result upload is represented.",
      ].join("")}
      eyebrow="APPROVED LABORATORY WORKSPACE"
    >
      <section className={styles.panel}>
        <p className={styles.protocol}>
          <b>Urgent-result protocol is primary.</b>
          <br />
          {data?.urgentProtocol}
        </p>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.grid}>
          {data?.orders.map((o) => (
            <article className={styles.card} key={o.id}>
              <span
                className={`${styles.pill} ${o.priority === "urgent" ? styles.urgent : ""}`}
              >
                {o.priority} · {o.status}
              </span>
              <h3>{o.tests.join(", ")}</h3>
              <p className={styles.meta}>{o.patientName}</p>
              <b>Minimum necessary context</b>
              <p>{o.clinicalContext}</p>
              <div className={styles.actions}>
                {o.status === "issued" && (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => void act(o, "accept")}
                    >
                      Accept
                    </button>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() =>
                        void act(o, "clarify", {
                          clarification:
                            "Please confirm fasting requirements before collection.",
                        })
                      }
                    >
                      Request clarification
                    </button>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() =>
                        void act(o, "reject", {
                          reasonCode: "capacity_unavailable",
                        })
                      }
                    >
                      Reject
                    </button>
                  </>
                )}
                {["accepted", "clarification_requested"].includes(o.status) && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void act(o, "schedule", {
                        scheduledAt: new Date(
                          Date.now() + 86400000,
                        ).toISOString(),
                      })
                    }
                  >
                    Schedule tomorrow
                  </button>
                )}
              </div>
              {["accepted", "scheduled"].includes(o.status) && (
                <form
                  className={styles.form}
                  onSubmit={(e) => void complete(e, o)}
                >
                  <h4>Synthetic result demonstration</h4>
                  <label>
                    Summary
                    <input
                      name="summary"
                      required
                      defaultValue="Demo result available"
                    />
                  </label>
                  <label>
                    Text-only result
                    <textarea
                      name="result"
                      required
                      defaultValue="Synthetic demonstration only — values are not from a real laboratory instrument."
                    />
                  </label>
                  <label>
                    Flag
                    <select name="flag">
                      <option>none</option>
                      <option>low</option>
                      <option>high</option>
                      <option>critical</option>
                    </select>
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="urgent" />
                    Urgent or critical result
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="protocol" />
                    Laboratory urgent-result protocol followed first
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="synthetic" required />I confirm
                    this is synthetic demonstration data
                  </label>
                  <button className={styles.button} disabled={busy}>
                    Complete with demo result
                  </button>
                </form>
              )}
            </article>
          ))}
        </div>
      </section>
    </OperationsWorkspace>
  );
}
