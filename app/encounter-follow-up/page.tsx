"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";
import { Action, InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Amendment = {
  id: string;
  amendmentType: string;
  patientSummary: string;
  reasonCode: string;
  createdAt: string;
};

type RecordItem = {
  appointmentId: string;
  noteId: string;
  originalSummary: string;
  finalizedAt: string;
  scheduledStart: string;
  providerName: string;
  amendments: Amendment[];
};

type FollowUp = {
  id: string;
  appointmentId: string;
  taskType: string;
  title: string;
  patientInstructions: string;
  dueWindowStart: string;
  dueWindowEnd: string;
  status: string;
  acknowledgedAt: string | null;
  version: number;
};

type Data = {
  records: RecordItem[];
  followUps: FollowUp[];
  boundary: string;
};

async function request(init?: RequestInit) {
  const response = await fetch("/api/encounter-continuity", { cache: "no-store", credentials: "same-origin", ...init });
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/encounter-follow-up");
    throw Error("Authentication required");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.data === undefined) throw Error(payload.message || payload.error || "Visit continuity is unavailable");
  return payload.data as Data;
}

function date(value: string) {
  return new Intl.DateTimeFormat("en-QA", { timeZone: "Asia/Qatar", dateStyle: "medium" }).format(new Date(value));
}

export default function EncounterFollowUpPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setError("");
    setData(await request());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function acknowledge(task: FollowUp) {
    setBusy(task.id);
    setError("");
    try {
      await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "acknowledge_follow_up", taskId: task.id, version: task.version }),
      });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to acknowledge");
    } finally {
      setBusy("");
    }
  }

  const followUpCount = data?.followUps.length ?? 0;
  const recordCount = data?.records.length ?? 0;
  const amendmentCount = data?.records.reduce((total, record) => total + record.amendments.length, 0) ?? 0;

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Visit continuity" title="Your original record, with every later update clearly linked." description="Review finalized visit instructions, attributed amendment history, and provider-recommended next steps without changing clinical content." />
    {data && <InlineNote><div><b>Follow-up stays attached to the finalized visit</b><p>{data.boundary}</p></div></InlineNote>}
    {!data && !error && <WorkspaceState tone="loading" title="Opening your visit continuity record" description="Loading finalized visits, follow-up tasks, and linked amendments." />}
    {!data && error && <WorkspaceState tone="error" title="Visit continuity is unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <>
      {error && <p className={styles.error}>{error}</p>}
      <section className={styles.metrics} aria-label="Visit continuity summary">
        <article className={styles.metric}><span>Open follow-ups</span><b>{followUpCount}</b></article>
        <article className={styles.metric}><span>Finalized visits</span><b>{recordCount}</b></article>
        <article className={styles.metric}><span>Linked amendments</span><b>{amendmentCount}</b></article>
      </section>

      <Surface className={styles.workspaceSurface}>
        <SectionHeading title="Recommended next steps" description="Provider-authored follow-up tasks linked to finalized visits." action={<StatusBadge>{followUpCount} {followUpCount === 1 ? "task" : "tasks"}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.followUps.length ? <div className={styles.grid}>{data.followUps.map((task) => <article className={styles.card} key={task.id}>
          <StatusBadge tone={task.status === "recommended" ? "warning" : "success"}>{task.taskType.replaceAll("_", " ")} · {task.status}</StatusBadge>
          <h3>{task.title}</h3>
          <p>{task.patientInstructions}</p>
          <p className={styles.meta}>Due between {date(task.dueWindowStart)} and {date(task.dueWindowEnd)}</p>
          {task.status === "recommended" ? <Action variant="primary" disabled={busy === task.id} onClick={() => void acknowledge(task)}>{busy === task.id ? "Acknowledging…" : "Acknowledge recommendation"}</Action> : <p className={styles.success}>✓ Acknowledged {task.acknowledgedAt ? date(task.acknowledgedAt) : ""}</p>}
        </article>)}</div> : <WorkspaceState title="No follow-up recommendations" description="Provider-recommended next steps will appear here after a finalized visit." />}</div>
      </Surface>

      <Surface className={styles.workspaceSurface}>
        <SectionHeading title="Original summaries and linked history" description="Finalized patient-facing instructions remain immutable; later amendments are shown in sequence." />
        <div className={styles.surfaceBody}>{data.records.length ? <div className={styles.list}>{data.records.map((record) => <article className={styles.card} key={record.noteId}>
          <div className={styles.row}><StatusBadge tone="success">Original · finalized</StatusBadge><span className={styles.meta}>{date(record.scheduledStart)} · {record.providerName}</span></div>
          <h3>Original patient-facing summary</h3>
          <p>{record.originalSummary || "No patient-facing instructions were recorded for this visit."}</p>
          {record.amendments.length ? <div className={styles.timeline}>{record.amendments.map((item) => <article key={item.id}>
            <div className={styles.row}><StatusBadge>{item.amendmentType}</StatusBadge><span className={styles.meta}>{date(item.createdAt)} · {item.reasonCode.replaceAll("_", " ")}</span></div>
            <p>{item.patientSummary}</p>
          </article>)}</div> : <p className={styles.muted}>No amendments have been linked to this original record.</p>}
        </article>)}</div> : <WorkspaceState title="No finalized visits" description="Finalized patient-facing visit records will appear here." />}</div>
      </Surface>
    </>}
  </Workspace></main>;
}
