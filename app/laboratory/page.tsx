"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
import { InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Order = { id: string; providerName: string; tests: string[]; priority: string; status: string; patientInstructions: string; signedAt: string; result: null | { resultText: string; summaryLabel: string; abnormalFlag: string; urgent: boolean; source: string; issuedAt: string } };
type Data = { orders: Order[]; boundary: string; flags: Record<string, boolean> };

export default function LaboratoryPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const response = await fetch("/api/laboratory", { cache: "no-store" });
    if (response.status === 401) {
      location.assign("/sign-in?redirect_url=/laboratory");
      return;
    }
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || "Laboratory orders unavailable");
    setData(payload.data);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Patient laboratory" title="Your signed orders, clearly tracked." description="See provider-issued test requests, preparation instructions, partner progress, and synthetic demonstration results in one controlled pathway." />
    {data && <InlineNote><div><b>Controlled laboratory boundary</b><p>{data.boundary}</p></div></InlineNote>}
    {!data && !error && <WorkspaceState tone="loading" title="Opening your laboratory workspace" description="Loading signed orders and declared results." />}
    {!data && error && <WorkspaceState tone="error" title="Laboratory workspace unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <Surface>
      <SectionHeading title="Laboratory orders" description="Signed requests and their latest declared status." action={<StatusBadge>{data.orders.length} {data.orders.length === 1 ? "order" : "orders"}</StatusBadge>} />
      <div className={styles.surfaceBody}>{error && <p className={styles.error}>{error}</p>}
      {data.orders.length ? <div className={styles.grid}>{data.orders.map((order) => <article className={styles.card} key={order.id}>
        <StatusBadge tone={order.priority === "urgent" ? "danger" : "neutral"}>{order.priority} · {order.status}</StatusBadge>
        <h3>{order.tests.join(", ")}</h3>
        <p className={styles.meta}>Ordered by {order.providerName} · Signed {new Date(order.signedAt).toLocaleDateString()}</p>
        <b>Preparation</b><p>{order.patientInstructions}</p>
        {order.result && <div className={styles.result}>
          <StatusBadge tone={order.result.urgent ? "danger" : "success"}>{order.result.summaryLabel}</StatusBadge>
          <p>{order.result.resultText}</p>
          <small>{order.result.source.replace("_", " ")} · {order.result.abnormalFlag}{order.result.urgent ? " · urgent protocol recorded" : ""}</small>
        </div>}
      </article>)}</div> : <WorkspaceState title="No laboratory orders" description="Your signed laboratory orders will appear here." />}</div>
    </Surface>}
  </Workspace></main>;
}
