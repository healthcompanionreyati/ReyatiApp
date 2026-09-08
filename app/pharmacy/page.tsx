"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
import { Action, InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Pharmacy = { organizationId: string; name: string; pickupEnabled: boolean; deliveryEnabled: boolean };
type Fulfilment = { id: string; pharmacyName: string; method: string; status: string; version: number };
type Refill = { id: string; requestType: string; status: string; providerDecisionReason?: string };
type Order = { id: string; medicationLabel: string; directions: string; quantityLabel: string; repeatsRemaining: number; validUntil: string; providerName: string; fulfilments: Fulfilment[]; refillRequests: Refill[] };
type Data = { pharmacies: Pharmacy[]; orders: Order[]; boundaries: Record<string, boolean> };

export default function PharmacyPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const response = await fetch("/api/pharmacy", { cache: "no-store" });
    if (response.status === 401) {
      location.assign("/sign-in?redirect_url=/pharmacy");
      return;
    }
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || "Pharmacy workspace unavailable");
    setData(payload.data);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function submit(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/pharmacy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Action failed");
      setNotice("Request recorded safely.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Controlled pharmacy" title="From provider-issued prescription to a pharmacy you choose." description="Review signed instructions, choose an approved pharmacy and configured fulfilment method, and follow each declared status. Refills always return to your provider for human review." />
    <InlineNote><div><b>Provider-issued prescriptions only</b><p>Qivaya does not infer medication actions from OCR and does not claim inventory, payment, controlled-drug, courier, or external pharmacy integration.</p></div></InlineNote>
    {!data && !error && <WorkspaceState tone="loading" title="Opening your pharmacy workspace" description="Loading approved prescriptions and declared fulfilment progress." />}
    {!data && error && <WorkspaceState tone="error" title="Pharmacy workspace unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <>
      {error && <p className={styles.error}>{error}</p>}
      {notice && <p className={styles.notice}>{notice}</p>}
      <Surface>
        <SectionHeading title="Prescriptions" description="Your current provider-issued medication instructions." action={<StatusBadge>{data.orders.length} {data.orders.length === 1 ? "prescription" : "prescriptions"}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.orders.length ? <div className={styles.grid}>{data.orders.map((order) => <article className={styles.card} key={order.id}>
          <StatusBadge tone="success">Provider issued</StatusBadge>
          <h2>{order.medicationLabel}</h2>
          <p>{order.directions}</p>
          <p className={styles.meta}>Quantity: {order.quantityLabel} · {order.repeatsRemaining} repeat(s) remaining · {order.providerName}</p>
          <p className={styles.meta}>Valid until {new Date(order.validUntil).toLocaleDateString()}</p>
          {order.fulfilments.map((item) => <div className={styles.timeline} key={item.id}><b>{item.pharmacyName}</b><p>{item.method} · {item.status.replaceAll("_", " ")}</p></div>)}
          {order.refillRequests.map((item) => <div className={styles.timeline} key={item.id}><b>{item.requestType} review</b><p>{item.status.replaceAll("_", " ")}</p></div>)}
          {!order.fulfilments.some((item) => !["completed", "rejected", "cancelled"].includes(item.status)) && <form className={styles.form} onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void submit({ action: "select_pharmacy", prescriptionOrderId: order.id, pharmacyOrganizationId: form.get("pharmacy"), method: form.get("method"), consentAccepted: form.get("consent") === "on", consentVersion: "pharmacy-selection-v1" });
          }}>
            <label>Approved pharmacy<select name="pharmacy" required><option value="">Select pharmacy</option>{data.pharmacies.map((pharmacy) => <option key={pharmacy.organizationId} value={pharmacy.organizationId}>{pharmacy.name}</option>)}</select></label>
            <label>Configured method<select name="method" required><option value="pickup">Pickup</option><option value="delivery">Delivery (only where configured)</option></select></label>
            <label className={styles.check}><input name="consent" type="checkbox" required />I explicitly select this pharmacy and consent to share the prescription details necessary for fulfilment.</label>
            <Action type="submit" variant="primary" disabled={busy}>Send to selected pharmacy</Action>
          </form>}
          <form className={styles.form} onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void submit({ action: form.get("type"), prescriptionOrderId: order.id, patientNote: form.get("note") });
          }}>
            <label>Refill or renewal<select name="type"><option value="request_refill">Request authorized refill</option><option value="request_renewal">Request renewal review</option></select></label>
            <label>Optional note<textarea name="note" maxLength={500} /></label>
            <Action type="submit" variant="secondary" disabled={busy}>Send to provider review</Action>
          </form>
        </article>)}</div> : <WorkspaceState title="No current prescriptions" description="Current provider-issued prescriptions will appear here." />}</div>
      </Surface>
    </>}
  </Workspace></main>;
}
