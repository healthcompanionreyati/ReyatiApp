"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/appointment-journey.module.css";
type Row = {
  id: string;
  connectionReference: string;
  eventFamily: string;
  anomalyCode: string;
  severityBand: string;
  sourceTimeBand: string;
  dispositionCode: string;
  status: string;
  version: number;
};
type Data = { cases: Row[]; notice: string };
const option = (values: string[]) =>
  values.map((value) => (
    <option key={value} value={value}>
      {value.replaceAll("_", " ")}
    </option>
  ));
export default function Page() {
  const [locale] = useReyatiLocale(),
    arabic = locale === "ar",
    [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/exchange-reconciliation", {
          cache: "no-store",
        }),
        payload = (await response.json().catch(() => ({}))) as {
          data?: Data;
          message?: string;
        };
      if (!response.ok || !payload.data)
        throw Error(payload.message ?? "Unable to load cases");
      setData(payload.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/exchange-reconciliation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        payload = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
      if (!response.ok) throw Error(payload.message ?? "Unable to update case");
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to update case",
      );
    } finally {
      setBusy(false);
    }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    await send({
      action: "create",
      ...Object.fromEntries(new FormData(form).entries()),
    });
    form.reset();
  }
  return (
    <AdminOperationsWorkspace
      title={arabic ? "مطابقة أحداث التكامل" : "Exchange reconciliation"}
      description={
        arabic
          ? "مراجعة بشرية للأحداث المكررة والمتأخرة والمتعارضة دون إعادة تشغيل أو تعديل تلقائي."
          : "Human review for duplicate, delayed, out-of-order, rejected, and conflicting events without automatic replay or correction."
      }
      eyebrow="INTEGRATION OPERATIONS"
    >
      <section className={styles.boundary}>
        <b>
          {arabic
            ? "بيانات مرجعية مشفرة فقط"
            : "Hashed references and coded evidence only"}
        </b>
        <span>
          {arabic
            ? "لا توجد حمولة سريرية أو هوية مريض أو أسرار أو استدعاءات خارجية."
            : "No clinical payload, patient identity, secrets, external callback, record mutation, or automatic closure."}
        </span>
      </section>
      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => void load()}>
            {arabic ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      )}
      <div className={styles.grid}>
        <form className={styles.panel} onSubmit={create}>
          <div className={styles.panelHead}>
            <h2>{arabic ? "فتح حالة مطابقة" : "Open reconciliation case"}</h2>
          </div>
          <label>
            External event reference
            <input name="eventReference" required maxLength={160} />
          </label>
          <label>
            Connection reference
            <input name="connectionReference" required maxLength={160} />
          </label>
          <label>
            Event family
            <select name="eventFamily">
              {option([
                "appointment_status",
                "payment_status",
                "fulfilment_status",
                "result_status",
                "notification_status",
              ])}
            </select>
          </label>
          <label>
            Anomaly
            <select name="anomalyCode">
              {option([
                "duplicate",
                "delayed",
                "out_of_order",
                "signature_rejected",
                "amount_or_currency_conflict",
                "identifier_conflict",
                "unsupported_transition",
              ])}
            </select>
          </label>
          <label>
            Severity
            <select name="severityBand">
              {option(["low", "medium", "high", "critical"])}
            </select>
          </label>
          <label>
            Source time band
            <select name="sourceTimeBand">
              {option([
                "under_5_minutes",
                "5_to_60_minutes",
                "1_to_24_hours",
                "over_24_hours",
                "unknown",
              ])}
            </select>
          </label>
          <button disabled={busy}>{busy ? "Saving…" : "Open case"}</button>
        </form>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>{arabic ? "طابور المطابقة" : "Reconciliation queue"}</h2>
            <span>{data?.cases.length ?? 0}</span>
          </div>
          <p>{data?.notice}</p>
          {!data?.cases.length ? (
            <div className={styles.empty}>
              <b>{arabic ? "لا توجد حالات" : "No cases waiting"}</b>
              <span>
                {arabic
                  ? "ستظهر الاستثناءات المسجلة هنا."
                  : "Recorded exceptions will appear here."}
              </span>
            </div>
          ) : (
            <div className={styles.list}>
              {data.cases.map((row) => (
                <article key={row.id}>
                  <div className={styles.cardTop}>
                    <b>{row.connectionReference}</b>
                    <span>{row.status}</span>
                  </div>
                  <p>
                    {[
                      row.eventFamily,
                      row.anomalyCode,
                      row.severityBand,
                      row.sourceTimeBand,
                      row.dispositionCode,
                    ].join(" · ")}
                  </p>
                  {row.status === "open" && (
                    <select
                      aria-label="Triage disposition"
                      disabled={busy}
                      defaultValue=""
                      onChange={(event) => {
                        if (event.target.value)
                          void send({
                            action: "triage",
                            caseId: row.id,
                            version: row.version,
                            dispositionCode: event.target.value,
                          });
                      }}
                    >
                      <option value="" disabled>
                        Triage…
                      </option>
                      {option([
                        "monitor_only",
                        "await_partner_evidence",
                        "manual_source_query",
                        "record_no_change",
                        "manual_compensating_action_required",
                      ])}
                    </select>
                  )}
                  {row.status === "under_review" && (
                    <select
                      aria-label="Resolution reason"
                      disabled={busy}
                      defaultValue=""
                      onChange={(event) => {
                        if (event.target.value)
                          void send({
                            action: "prepare_resolution",
                            caseId: row.id,
                            version: row.version,
                            reasonCode: event.target.value,
                          });
                      }}
                    >
                      <option value="" disabled>
                        Prepare resolution…
                      </option>
                      {option([
                        "duplicate_confirmed",
                        "source_state_confirmed",
                        "event_rejected_validly",
                        "manual_action_recorded",
                        "partner_correction_received",
                        "insufficient_evidence_returned",
                      ])}
                    </select>
                  )}
                  {row.status === "resolution_pending" && (
                    <div>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void send({
                            action: "review_resolution",
                            decisionCode: "close_recorded",
                            caseId: row.id,
                            version: row.version,
                          })
                        }
                      >
                        Close recorded
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void send({
                            action: "review_resolution",
                            decisionCode: "return_for_review",
                            caseId: row.id,
                            version: row.version,
                          })
                        }
                      >
                        Return
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminOperationsWorkspace>
  );
}
