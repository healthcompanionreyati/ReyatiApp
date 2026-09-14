"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
type Order = {
  id: string;
  patientName: string;
  studyType: string;
  bodyRegion: string;
  clinicalIndication: string;
  priority: string;
  status: string;
  version: number;
};
type Data = {
  partner: { organizationName: string };
  orders: Order[];
  urgentProtocol: string;
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/partner/diagnostic-imaging", {
    cache: "no-store",
    ...init,
  });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/partner/diagnostic-imaging");
    throw new Error("Sign in required");
  }
  if (!response.ok)
    throw new Error(
      payload.message || payload.error || "Imaging workspace unavailable",
    );
  return payload.data;
}
export default function PartnerDiagnosticImaging() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api()
        .then(setData)
        .catch((reason) => setError(reason.message)),
    [],
  );
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function act(
    order: Order,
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
          orderId: order.id,
          version: order.version,
          action,
          ...extra,
        }),
      });
      await load();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to update imaging order",
      );
    } finally {
      setBusy(false);
    }
  }
  async function complete(event: FormEvent<HTMLFormElement>, order: Order) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    await act(order, "complete", {
      findingsText: values.get("findings"),
      impressionText: values.get("impression"),
      recommendationsText: values.get("recommendations"),
      urgentFinding: values.get("urgent") === "on",
      partnerProtocolAttested: values.get("protocol") === "on",
      syntheticDemoConfirmed: values.get("synthetic") === "on",
      finalReportConfirmed: values.get("final") === "on",
    });
  }
  return (
    <OperationsWorkspace
      role="partner"
      title="Coordinate studies with minimum necessary detail."
      description={[
        data?.partner.organizationName || "Authorized imaging organization",
        " can accept, reject, clarify, schedule, and complete assigned orders. No image upload or viewer is provided.",
      ].join("")}
      eyebrow="APPROVED IMAGING WORKSPACE"
    >
      <section className={styles.panel}>
        <p className={styles.protocol}>
          <b>External urgent-finding protocol is primary.</b>
          <br />
          {data?.urgentProtocol}
        </p>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.grid}>
          {data?.orders.map((order) => (
            <article className={styles.card} key={order.id}>
              <span
                className={`${styles.pill} ${order.priority === "urgent" ? styles.urgent : ""}`}
              >
                {order.priority} · {order.status}
              </span>
              <h3>
                {order.studyType} · {order.bodyRegion}
              </h3>
              <p className={styles.meta}>{order.patientName}</p>
              <b>Minimum necessary indication</b>
              <p>{order.clinicalIndication}</p>
              <div className={styles.actions}>
                {order.status === "issued" && (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => void act(order, "accept")}
                    >
                      Accept
                    </button>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() =>
                        void act(order, "clarify", {
                          clarification:
                            "Please confirm preparation and contraindication details.",
                        })
                      }
                    >
                      Request clarification
                    </button>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() =>
                        void act(order, "reject", {
                          reasonCode: "service_unavailable",
                        })
                      }
                    >
                      Reject
                    </button>
                  </>
                )}
                {["accepted", "clarification_requested"].includes(
                  order.status,
                ) && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void act(order, "schedule", {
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
              {["accepted", "scheduled"].includes(order.status) && (
                <form
                  className={styles.form}
                  onSubmit={(event) => void complete(event, order)}
                >
                  <h4>Final synthetic text-only report</h4>
                  <label>
                    Findings
                    <textarea
                      name="findings"
                      required
                      defaultValue="Synthetic demonstration only — no diagnostic images were received, stored, or interpreted by Qivaya."
                    />
                  </label>
                  <label>
                    Impression
                    <textarea
                      name="impression"
                      required
                      defaultValue="Synthetic demo impression for workflow illustration only."
                    />
                  </label>
                  <label>
                    Recommendations
                    <textarea
                      name="recommendations"
                      required
                      defaultValue="Follow the ordering provider's clinical guidance."
                    />
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="urgent" />
                    Urgent finding
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="protocol" />
                    External urgent-finding protocol followed first
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="synthetic" required />
                    This is synthetic demonstration data
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="final" required />
                    This text-only report is final
                  </label>
                  <button className={styles.button} disabled={busy}>
                    Complete with final demo report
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
