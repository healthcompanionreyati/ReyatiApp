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

type ModerationItem = { id: string; status: string; reasonCode: string; moderationVersion: number };
type Review = { id: string; overallRating: number; reviewText: string; locale: string; publishedAt: string };
type Aggregate = { total: number; overall: string; communication: string; timeliness: string; clarity: string };
type Data = {
  thresholdMet: boolean;
  minimum: number;
  aggregate: Aggregate | null;
  reviews: Review[];
  moderationItems: ModerationItem[];
  patientIdentityIncluded: boolean;
};

async function api(init?: RequestInit) {
  const response = await fetch("/api/provider/reviews", { cache: "no-store", ...init });
  const payload = await response.json().catch(() => ({})) as { data?: Data; message?: string; error?: string };
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/provider/reviews");
    throw new Error("Sign in required");
  }
  if (!response.ok || !payload.data) throw new Error(payload.message || payload.error || "Review summary unavailable");
  return payload.data;
}

export default function ProviderReviewsPage() {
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

  async function appeal(event: FormEvent<HTMLFormElement>, item: ModerationItem) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "appeal",
          reviewId: item.id,
          version: item.moderationVersion,
          reasonCode: form.get("reason"),
          statement: form.get("statement"),
        }),
      });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to appeal");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content"><Workspace>
    <PageHeading
      eyebrow="Verified experience · تجربة موثّقة"
      title="Patient experience, with context."
      description="See privacy-safe service feedback after the publication threshold is met. No score changes provider access or clinical standing automatically."
    />
    <InlineNote icon="shield"><div>
      <b>Anonymous, human-moderated feedback</b>
      <p>No patient identity or clinical content is disclosed. Aggregates remain unavailable until at least {data?.minimum ?? 5} verified reviews are published.</p>
    </div></InlineNote>

    {!data && !error && <WorkspaceState tone="loading" title="Opening experience insights" description="Loading privacy-safe aggregates and moderation outcomes." />}
    {!data && error && <WorkspaceState tone="error" title="Experience insights are unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}

    {data && <div className={styles.list}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Surface>
        <SectionHeading title="Published insight" description="Service-experience signals only; clinical records are never included." action={<StatusBadge tone={data.thresholdMet ? "success" : "warning"}>{data.thresholdMet ? "Threshold met" : `${data.reviews.length}/${data.minimum} published`}</StatusBadge>} />
        <div className={styles.surfaceBody}>
          {data.thresholdMet && data.aggregate ? <div className={styles.metrics}>{Object.entries(data.aggregate).map(([key, value]) => <article className={styles.metric} key={key}><b>{value}</b><span>{key}</span></article>)}</div> : <WorkspaceState title="Aggregate held for privacy" description={`Insights appear after ${data.minimum} verified reviews have been approved and published.`} />}
        </div>
      </Surface>

      <Surface>
        <SectionHeading title="Published comments" description="Verified, anonymous and approved by a human moderator." action={<StatusBadge>{data.reviews.length}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.reviews.length ? <div className={styles.list}>{data.reviews.map((review) => <article className={styles.card} key={review.id} dir={review.locale === "ar" ? "rtl" : "ltr"}>
          <header><b>{"★".repeat(review.overallRating)}<span>{"★".repeat(5 - review.overallRating)}</span></b><small>{new Date(review.publishedAt).toLocaleDateString()}</small></header>
          {review.reviewText && <p>{review.reviewText}</p>}
          <small>Verified appointment · anonymous · human moderated</small>
        </article>)}</div> : <WorkspaceState title="No published comments yet" description="Approved comments will appear when the privacy threshold is met." />}</div>
      </Surface>

      <Surface>
        <SectionHeading title="Moderation and appeals" description="Challenge a hidden review through the recorded human-review workflow." action={<StatusBadge>{data.moderationItems.length}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.moderationItems.length ? <div className={styles.list}>{data.moderationItems.map((item) => <article className={styles.card} key={item.id}>
          <header><StatusBadge tone={item.status === "hidden" ? "warning" : "neutral"}>{item.status.replaceAll("_", " ")}</StatusBadge><small>Moderation version {item.moderationVersion}</small></header>
          <p>Reason: {item.reasonCode || "policy review"}</p>
          {item.status === "hidden" && <form className={styles.form} onSubmit={(event) => void appeal(event, item)}>
            <label>Appeal reason<select name="reason" required><option value="decision_error">Decision error</option><option value="context_missing">Context missing</option><option value="policy_misapplied">Policy misapplied</option><option value="other">Other</option></select></label>
            <label className={styles.wide}>Statement<textarea name="statement" minLength={20} maxLength={800} required /></label>
            <div className={`${styles.actions} ${styles.wide}`}><Action type="submit" variant="primary" disabled={busy}>Submit human-review appeal · إرسال اعتراض</Action></div>
          </form>}
        </article>)}</div> : <WorkspaceState title="No moderation actions" description="There are no review decisions requiring your attention." />}</div>
      </Surface>
    </div>}
  </Workspace></main>;
}
