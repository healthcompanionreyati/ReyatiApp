"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";
import { InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Order = { id: string; tests: string[]; organizationName: string; status: string; signedAt: string };
type Collection = { id: string; tests: string[]; organizationName: string; status: string; version: number; requestedWindowStart: string; requestedWindowEnd: string; arrivalWindowStart: string | null; arrivalWindowEnd: string | null; accessibilityNeeds: string; holdReasonCode: string | null; collector: null | { displayName: string; roleLabel: string } };
type Data = { eligibleOrders: Order[]; requests: Collection[]; consentVersion: string; boundaries: Record<string, boolean> };

async function api(init?: RequestInit) {
  const response = await fetch("/api/sample-collection", { cache: "no-store", ...init });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/sample-collection");
    throw new Error("Sign in required");
  }
  if (!response.ok) throw new Error(payload.message || payload.error || "Sample collection is unavailable");
  return payload.data as Data;
}

export default function SampleCollectionPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    setData(await api());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "request_collection", laboratoryOrderId: values.get("order"), addressLine: values.get("address"), area: values.get("area"), accessInstructions: values.get("access"), accessibilityNeeds: values.get("accessibility"), requestedWindowStart: new Date(String(values.get("start"))).toISOString(), requestedWindowEnd: new Date(String(values.get("end"))).toISOString(), explicitConsent: values.get("consent") === "on", consentVersion: data?.consentVersion }) });
      setNotice("Collection request sent to the approved laboratory partner.");
      event.currentTarget.reset();
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to request collection");
    } finally {
      setBusy(false);
    }
  }

  async function act(item: Collection, action: string, reasonCode?: string) {
    setBusy(true);
    setError("");
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, requestId: item.id, version: item.version, reasonCode }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update request");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Controlled home collection" title="Your signed lab order, collected at home." description="Choose an eligible provider-signed order and a suitable window. The approved laboratory controls acceptance, scheduling, and verified collector assignment." />
    <InlineNote><div><b>Minimum necessary collection details</b><p>No live location tracking, automatic assignment, external courier, or result interpretation.</p></div></InlineNote>
    {!data && !error && <WorkspaceState tone="loading" title="Opening home collection" description="Loading eligible signed orders and existing requests." />}
    {!data && error && <WorkspaceState tone="error" title="Sample collection is unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <div className={styles.layout}>
      <Surface>
        <SectionHeading title="Request home collection" description="Choose one signed laboratory order and a preferred arrival window." action={<StatusBadge>{data.eligibleOrders.length} eligible</StatusBadge>} />
        <div className={styles.surfaceBody}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          <form className={styles.form} onSubmit={submit}>
            <label>Eligible signed order<select name="order" required><option value="">Choose an order</option>{data.eligibleOrders.map((order) => <option value={order.id} key={order.id}>{order.tests.join(", ")} · {order.organizationName}</option>)}</select></label>
            <label>Address<input name="address" required maxLength={300} /></label>
            <label>Area<input name="area" required maxLength={100} /></label>
            <div className={styles.row}><label>Preferred start<input name="start" type="datetime-local" required /></label><label>Preferred end<input name="end" type="datetime-local" required /></label></div>
            <label>Access instructions<textarea name="access" maxLength={500} /></label>
            <label>Accessibility needs<textarea name="accessibility" maxLength={500} placeholder="Mobility, communication, or entry support" /></label>
            <label className={styles.check}><input type="checkbox" name="consent" required />I explicitly consent to share the minimum necessary collection details with the assigned approved organization.</label>
            <button className={styles.primary} disabled={busy || !data.eligibleOrders.length}>Send controlled request</button>
          </form>
        </div>
      </Surface>
      <Surface>
        <SectionHeading title="Collection requests" description="Partner-declared progress and verified collector details." action={<StatusBadge>{data.requests.length}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.requests.length ? <div className={styles.list}>{data.requests.map((item) => <article className={styles.card} key={item.id}>
          <header><div><h3>{item.tests.join(", ")}</h3><span className={styles.meta}>{item.organizationName}</span></div><StatusBadge tone={item.status === "safety_hold" ? "danger" : "neutral"}>{item.status.replaceAll("_", " ")}</StatusBadge></header>
          <div className={styles.details}><div><small>Requested window</small>{new Date(item.requestedWindowStart).toLocaleString()} – {new Date(item.requestedWindowEnd).toLocaleTimeString()}</div><div><small>Confirmed arrival</small>{item.arrivalWindowStart ? `${new Date(item.arrivalWindowStart).toLocaleString()} – ${new Date(item.arrivalWindowEnd!).toLocaleTimeString()}` : "Awaiting partner schedule"}</div></div>
          {item.collector && <p className={styles.collector}><b>{item.collector.displayName}</b><br /><small>{item.collector.roleLabel} · verify identity before collection</small></p>}
          {item.status === "safety_hold" && <p className={styles.hold}>This visit is paused for controlled review. No collection should continue.</p>}
          <div className={styles.actions}>{["requested", "accepted", "scheduled", "assigned"].includes(item.status) && <button className={styles.danger} disabled={busy} onClick={() => void act(item, "cancel")}>Cancel request</button>}{["scheduled", "assigned", "arrived"].includes(item.status) && <><button className={styles.quiet} disabled={busy} onClick={() => void act(item, "report_concern", "identity_mismatch")}>Identity mismatch</button><button className={styles.quiet} disabled={busy} onClick={() => void act(item, "report_concern", "missed_visit")}>Missed visit</button><button className={styles.danger} disabled={busy} onClick={() => void act(item, "report_concern", "safety_concern")}>Safety concern</button></>}</div>
        </article>)}</div> : <WorkspaceState title="No home collection requests" description="Requests sent from an eligible signed laboratory order will appear here." />}</div>
      </Surface>
    </div>}
  </Workspace></main>;
}
