"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
type Request = {
  id: string;
  patientName: string;
  medicationLabel: string;
  directions: string;
  quantityLabel: string;
  method: string;
  status: string;
  version: number;
  pharmacyName: string;
  prescriptionSource: string;
  prescriptionApprovalStatus: string;
};
type Data = { requests: Request[]; minimumNecessary: boolean };
const actionFor = (status: string, method: string) =>
  status === "submitted"
    ? ["accept", "reject", "clarify", "cancel"]
    : status === "clarification_requested"
      ? ["accept", "reject", "cancel"]
      : status === "accepted"
        ? ["prepare", "cancel"]
        : status === "preparing"
          ? ["ready", "cancel"]
          : status === "ready"
            ? method === "pickup"
              ? ["collect", "cancel"]
              : ["complete", "cancel"]
            : status === "collected"
              ? ["complete"]
              : [];
export default function PartnerPharmacy() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch("/api/partner/pharmacy", { cache: "no-store" }),
      p = await r.json();
    if (r.status === 401) {
      location.assign("/sign-in?redirect_url=/partner/pharmacy");
      return;
    }
    if (!r.ok) throw new Error(p.message || "Pharmacy console unavailable");
    setData(p.data);
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load().catch((e) => setError(e.message)));
  }, [load]);
  async function submit(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/partner/pharmacy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = await r.json();
      if (!r.ok) throw new Error(p.message || "Action failed");
      setNotice("Status updated and patient notified in app.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <OperationsWorkspace
      role="partner"
      title="A controlled queue, with every handoff declared."
      description="Accept, clarify, prepare, mark ready, collect, complete, reject, or cancel through valid transitions. This workspace does not claim inventory, payment, controlled-drug, or courier connectivity."
      eyebrow="APPROVED PHARMACY CONSOLE"
      actions={
        <>
          <ActionLink href="/partner/pharmacy" variant="quiet">
            Pharmacy fulfilment
          </ActionLink>
          <ActionLink href="/notifications" variant="quiet">
            Notifications
          </ActionLink>
        </>
      }
    >
      <section className={styles.panel}>
        <p className={styles.boundary}>
          Minimum necessary access: medication and fulfilment instructions
          appear only for a patient-selected approved pharmacy. Source and
          approval are checked again before every transition.
        </p>
        {error && <p className={styles.error}>{error}</p>}
        {notice && <p className={styles.notice}>{notice}</p>}
        <div className={styles.grid}>
          {data?.requests.map((item) => (
            <article className={styles.card} key={item.id}>
              <span className={styles.pill}>
                {item.status.replaceAll("_", " ")}
              </span>
              <h2>{item.medicationLabel}</h2>
              <p>
                {item.patientName} · {item.pharmacyName}
              </p>
              <p>{item.directions}</p>
              <p className={styles.meta}>
                {item.quantityLabel} · {item.method} · {item.prescriptionSource}{" "}
                / {item.prescriptionApprovalStatus}
              </p>
              {actionFor(item.status, item.method).map((action) => (
                <form
                  className={styles.form}
                  key={action}
                  onSubmit={(e: FormEvent<HTMLFormElement>) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void submit({
                      fulfilmentId: item.id,
                      version: item.version,
                      action,
                      message: f.get("detail"),
                      reasonCode: f.get("detail"),
                    });
                  }}
                >
                  {["clarify", "reject", "cancel"].includes(action) && (
                    <label>
                      {action === "clarify"
                        ? "Clarification message"
                        : "Reason code"}
                      <input name="detail" maxLength={600} required />
                    </label>
                  )}
                  <button
                    className={
                      action === "reject" || action === "cancel"
                        ? styles.danger
                        : ""
                    }
                    disabled={busy}
                  >
                    {action.replaceAll("_", " ")}
                  </button>
                </form>
              ))}
            </article>
          ))}
          {data && !data.requests.length && (
            <p className={styles.empty}>No pharmacy fulfilment requests.</p>
          )}
        </div>
      </section>
    </OperationsWorkspace>
  );
}
