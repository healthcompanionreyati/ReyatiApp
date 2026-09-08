"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/app/clinical-services.module.css";
import { InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Report = { source: string; reportStatus: string; findingsText: string; impressionText: string; recommendationsText: string; urgentFinding: boolean; partnerProtocolAttested: boolean; issuedAt: string };
type Order = { id: string; providerName: string; organizationName: string; studyType: string; bodyRegion: string; priority: string; status: string; preparationInstructions: string; signedAt: string; scheduledAt: string | null; report: Report | null };
type Data = { orders: Order[]; boundary: string; urgentProtocol: string };

export default function DiagnosticImagingPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const response = await fetch("/api/diagnostic-imaging", { cache: "no-store" });
    if (response.status === 401) {
      location.assign("/sign-in?redirect_url=/diagnostic-imaging");
      return;
    }
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || "Diagnostic imaging unavailable");
    setData(payload.data);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Patient diagnostic imaging" title="Your imaging journey, clearly coordinated." description="Track signed orders, preparation, scheduling, and final text-only synthetic reports in one protected workspace." />
    {data && <InlineNote><div><b>Controlled imaging boundary</b><p>{data.boundary}</p></div></InlineNote>}
    {data?.urgentProtocol && <p className={styles.protocol}><b>Urgent findings:</b> {data.urgentProtocol}</p>}
    {!data && !error && <WorkspaceState tone="loading" title="Opening your imaging workspace" description="Loading signed orders and their latest declared status." />}
    {!data && error && <WorkspaceState tone="error" title="Imaging workspace unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <Surface>
      <SectionHeading title="Imaging orders" description="Provider-issued requests and partner-declared progress." action={<StatusBadge>{data.orders.length} {data.orders.length === 1 ? "order" : "orders"}</StatusBadge>} />
      <div className={styles.surfaceBody}>{error && <p className={styles.error}>{error}</p>}
      {data.orders.length ? <div className={styles.grid}>{data.orders.map((order) => <article className={styles.card} key={order.id}>
        <StatusBadge tone={order.priority === "urgent" ? "danger" : "neutral"}>{order.priority} · {order.status}</StatusBadge>
        <h3>{order.studyType} · {order.bodyRegion}</h3>
        <p className={styles.meta}>{order.organizationName} · Ordered by {order.providerName} · Signed {new Date(order.signedAt).toLocaleDateString()}</p>
        <b>Preparation</b><p>{order.preparationInstructions}</p>
        {order.scheduledAt && <p><b>Scheduled:</b> {new Date(order.scheduledAt).toLocaleString()}</p>}
        {order.report && <div className={styles.report}>
          <StatusBadge tone={order.report.urgentFinding ? "danger" : "success"}>{order.report.source.replace("_", " ")} · {order.report.reportStatus}</StatusBadge>
          <h4>Findings</h4><p>{order.report.findingsText}</p>
          <h4>Impression</h4><p>{order.report.impressionText}</p>
          <h4>Recommendations</h4><p>{order.report.recommendationsText}</p>
          {order.report.urgentFinding && <small>Urgent finding · external protocol attestation recorded</small>}
        </div>}
      </article>)}</div> : <WorkspaceState title="No imaging orders" description="Signed diagnostic imaging orders will appear here." />}</div>
    </Surface>}
  </Workspace></main>;
}
