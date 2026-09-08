"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";
import {
  Action,
  InlineNote,
  PageHeading,
  SectionHeading,
  StatusBadge,
  Surface,
  Workspace,
  WorkspaceState,
} from "@/app/ui/Workspace";

type Review = {
  id: string;
  overallRating: number;
  communicationRating: number;
  timelinessRating: number;
  clarityRating: number;
  wouldRecommend: boolean;
  reviewText: string;
  locale: string;
  status: string;
  reasonCode: string | null;
  contentVersion: number;
  moderationVersion: number;
  submittedAt: string;
};
type Appeal = { id: string; reviewId: string; reasonCode: string; statement: string; status: string };
type Rehearsal = { id: string; result: string; scenarioCount: number; executedAt: string };
type Data = { metrics: Record<string, number>; queue: Review[]; appeals: Appeal[]; rehearsals: Rehearsal[]; automatedDecisions: boolean; patientIdentityIncluded: boolean };

async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/reviews", { cache: "no-store", ...init });
  const payload = await response.json().catch(() => ({})) as { data?: Data; message?: string; error?: string };
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/admin/reviews");
    throw new Error("Sign in required");
  }
  if (!response.ok || !payload.data) throw new Error(payload.message || payload.error || "Moderation unavailable");
  return payload.data;
}

export default function ReviewModerationPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    setData(await api());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function decide(event: FormEvent<HTMLFormElement>, review: Review) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: form.get("action"),
          reviewId: review.id,
          version: review.moderationVersion,
          reasonCode: form.get("reason"),
          note: form.get("note"),
          manualDecisionAttestation: form.get("attest") === "on",
        }),
      });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to moderate");
    } finally {
      setBusy(false);
    }
  }

  async function rehearse() {
    setBusy(true);
    setError("");
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "run_rehearsal" }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to rehearse");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Review integrity · نزاهة التقييمات" title="Verified review governance" description="Assess bounded service-experience text using declared reason codes. Every publication, removal and appeal decision remains human, versioned and auditable." />
    <InlineNote icon="shield"><div><b>Human moderation only</b><p>Patient identity, appointment details and clinical records are excluded. Automated decisions and external publishing remain disabled.</p></div></InlineNote>

    {!data && !error && <WorkspaceState tone="loading" title="Opening review governance" description="Loading the moderation queue and rehearsal evidence." />}
    {!data && error && <WorkspaceState tone="error" title="Review governance is unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}

    {data && <div className={styles.list}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Surface>
        <SectionHeading title="Queue overview" description="Aggregate workflow counts without patient identity." />
        <div className={styles.surfaceBody}><div className={styles.metrics}>{Object.entries(data.metrics).map(([status, value]) => <article className={styles.metric} key={status}><b>{value}</b><span>{status.replaceAll("_", " ")}</span></article>)}</div></div>
      </Surface>

      <Surface>
        <SectionHeading title="Moderation queue · قائمة المراجعة" description="Record one explicit, attested human decision per version." action={<StatusBadge tone={data.queue.length ? "warning" : "success"}>{data.queue.length} awaiting review</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.queue.length ? <div className={styles.reviewGrid}>{data.queue.map((review) => <article className={styles.card} key={review.id}>
          <header><StatusBadge tone={review.status === "appeal_pending" ? "warning" : "neutral"}>{review.status.replaceAll("_", " ")}</StatusBadge><small>v{review.contentVersion}.{review.moderationVersion}</small></header>
          <p className={styles.ratingLine}>Overall {review.overallRating} · Communication {review.communicationRating} · Time {review.timelinessRating} · Clarity {review.clarityRating}</p>
          <p dir={review.locale === "ar" ? "rtl" : "ltr"}>{review.reviewText || "No written comment / لا يوجد تعليق"}</p>
          <form className={styles.form} onSubmit={(event) => void decide(event, review)}>
            <label>Decision<select name="action" required>{review.status === "appeal_pending" ? <><option value="restore">Restore</option><option value="uphold">Uphold removal</option></> : <><option value="approve">Approve</option><option value="hide">Hide</option><option value="request_edit">Request edit</option></>}</select></label>
            <label>Reason code<select name="reason" required><option value="other">Policy satisfied / other</option><option value="medical_claim">Medical claim</option><option value="personal_data">Personal data</option><option value="abusive_language">Abusive language</option><option value="irrelevant">Irrelevant</option><option value="conflict_of_interest">Conflict of interest</option></select></label>
            <label className={styles.wide}>Decision note<textarea name="note" minLength={8} maxLength={500} required /></label>
            <label className={styles.check}><input name="attest" type="checkbox" required />I attest this is my human moderation decision. / أقر بأن هذا قرار مراجعة بشري.</label>
            <div className={`${styles.actions} ${styles.wide}`}><Action type="submit" variant="primary" disabled={busy}>Record decision · تسجيل القرار</Action></div>
          </form>
        </article>)}</div> : <WorkspaceState tone="success" title="Moderation queue is clear" description="There are no reviews awaiting a decision." />}</div>
      </Surface>

      <div className={styles.governance}>
        <Surface><SectionHeading title="Appeals · الاعتراضات" action={<StatusBadge>{data.appeals.length}</StatusBadge>} /><div className={styles.surfaceBody}>{data.appeals.length ? data.appeals.map((appeal) => <article className={styles.appeal} key={appeal.id}><header><b>{appeal.reasonCode.replaceAll("_", " ")}</b><StatusBadge>{appeal.status.replaceAll("_", " ")}</StatusBadge></header><p>{appeal.statement}</p></article>) : <WorkspaceState title="No pending appeals" />}</div></Surface>
        <Surface><SectionHeading title="Safety rehearsal" description="Run the existing zero-side-effect moderation scenarios." /><div className={styles.surfaceBody}><Action variant="primary" disabled={busy} onClick={() => void rehearse()}>Run 16-scenario rehearsal</Action><div className={styles.list}>{data.rehearsals.map((item) => <article className={styles.card} key={item.id}><header><b>{item.result}</b><StatusBadge>{item.scenarioCount}/16</StatusBadge></header><small>{new Date(item.executedAt).toLocaleString()}</small></article>)}</div></div></Surface>
      </div>
    </div>}
  </Workspace></main>;
}
