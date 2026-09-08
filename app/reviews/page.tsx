"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";
import { Action, InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Opportunity = { appointmentId: string; providerName: string; specialty: string; scheduledStart: string };
type Review = { id: string; appointmentId: string; overallRating: number; communicationRating: number; timelinessRating: number; clarityRating: number; wouldRecommend: boolean; reviewText: string; locale: string; status: string; contentVersion: number; canEditOrWithdraw: boolean };
type Data = { opportunities: Opportunity[]; reviews: Review[]; policyVersion: string; editWindowDays: number };

async function api(init?: RequestInit) {
  const response = await fetch("/api/reviews", { cache: "no-store", ...init });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/reviews");
    throw new Error("Sign in required");
  }
  if (!response.ok) throw new Error(payload.message || payload.error || "Reviews are unavailable");
  return payload.data as Data;
}

const ratingOptions = [1, 2, 3, 4, 5];

export default function ReviewsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Review | null>(null);
  const load = useCallback(async () => {
    setError("");
    setData(await api());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      action: editing ? "edit" : "submit",
      appointmentId: form.get("appointmentId"),
      reviewId: editing?.id,
      version: editing?.contentVersion,
      overallRating: form.get("overall"),
      communicationRating: form.get("communication"),
      timelinessRating: form.get("timeliness"),
      clarityRating: form.get("clarity"),
      wouldRecommend: form.get("recommend") === "on",
      reviewText: form.get("text"),
      locale: form.get("locale"),
      nonClinicalAcknowledgement: form.get("ack") === "on",
      policyVersion: data?.policyVersion,
    };
    setBusy(true);
    setError("");
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      setNotice(editing ? "Review updated and returned to human moderation. / تم تحديث التقييم وإعادته للمراجعة البشرية." : "Verified review submitted for human moderation. / تم إرسال التقييم الموثق للمراجعة البشرية.");
      setEditing(null);
      event.currentTarget.reset();
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save review");
    } finally {
      setBusy(false);
    }
  }

  async function withdraw(review: Review) {
    if (!confirm("Withdraw this review? / هل تريد سحب هذا التقييم؟")) return;
    setBusy(true);
    try {
      await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "withdraw", reviewId: review.id, version: review.contentVersion }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to withdraw review");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content"><Workspace>
    <PageHeading eyebrow="Verified patient voice · صوت المريض الموثّق" title="Share a care experience, safely." description="Only completed Qivaya appointments are eligible. Describe the service experience without clinical or private medical information; every publication decision is made by a person." />
    <InlineNote><div><b>Service feedback, not clinical advice</b><p dir="auto">One review per completed encounter · no patient identity shown · provider aggregates require at least five published reviews.</p></div></InlineNote>
    {!data && !error && <WorkspaceState tone="loading" title="Opening your review workspace" description="Loading eligible appointments and your private review history." />}
    {!data && error && <WorkspaceState tone="error" title="Reviews are unavailable" description={error} actionLabel="Try again" onAction={() => void load().catch((reason) => setError(reason.message))} />}
    {data && <div className={styles.layout}>
      <Surface>
        <SectionHeading title={editing ? "Edit review · تعديل التقييم" : "Verified review · تقييم موثّق"} description="Use the same structured criteria for every completed appointment." />
        <div className={styles.surfaceBody}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          <form className={styles.form} onSubmit={submit}>
            {!editing && <label>Completed appointment · الموعد المكتمل<select name="appointmentId" required><option value="">Choose · اختر</option>{data.opportunities.map((opportunity) => <option key={opportunity.appointmentId} value={opportunity.appointmentId}>{opportunity.providerName} · {opportunity.specialty} · {new Date(opportunity.scheduledStart).toLocaleDateString()}</option>)}</select></label>}
            <div className={styles.ratingGrid}>{[["overall", "Overall · عام", editing?.overallRating], ["communication", "Communication · التواصل", editing?.communicationRating], ["timeliness", "Timeliness · الالتزام بالوقت", editing?.timelinessRating], ["clarity", "Clarity · الوضوح", editing?.clarityRating]].map(([name, label, current]) => <label key={String(name)}>{label}<select name={String(name)} required defaultValue={current ? String(current) : ""}><option value="">1–5</option>{ratingOptions.map((rating) => <option value={rating} key={rating}>{rating}</option>)}</select></label>)}</div>
            <label>Language · اللغة<select name="locale" defaultValue={editing?.locale || "en"}><option value="en">English</option><option value="ar">العربية</option></select></label>
            <label>Service experience (optional) · تجربة الخدمة<textarea name="text" minLength={10} maxLength={600} defaultValue={editing?.reviewText} placeholder="Staff communication, timeliness, clarity, or access only / التواصل أو الوقت أو الوضوح أو سهولة الوصول فقط" /></label>
            <label className={styles.check}><input type="checkbox" name="recommend" defaultChecked={editing?.wouldRecommend} />I would recommend this provider · أوصي بهذا مقدم الرعاية</label>
            <label className={styles.check}><input type="checkbox" name="ack" required />I confirm this contains no clinical claims or private medical information. / أؤكد أن النص لا يتضمن ادعاءات سريرية أو معلومات طبية خاصة.</label>
            <div className={styles.actions}><Action type="submit" variant="primary" disabled={busy || (!editing && !data.opportunities.length)}>{editing ? "Save & re-submit · حفظ" : "Submit for review · إرسال"}</Action>{editing && <Action onClick={() => setEditing(null)}>Cancel · إلغاء</Action>}</div>
          </form>
        </div>
      </Surface>
      <Surface>
        <SectionHeading title="Your reviews · تقييماتك" description="Your submissions and their current moderation status." action={<StatusBadge>{data.reviews.length}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.reviews.length ? <div className={styles.list}>{data.reviews.map((review) => <article className={styles.card} key={review.id}>
          <header><b>{"★".repeat(review.overallRating)}<span>{"★".repeat(5 - review.overallRating)}</span></b><StatusBadge tone={review.status === "published" ? "success" : "neutral"}>{review.status.replaceAll("_", " ")}</StatusBadge></header>
          {review.reviewText && <p>{review.reviewText}</p>}
          <small>Verified appointment · version {review.contentVersion} · identity never public</small>
          {review.canEditOrWithdraw && <div className={styles.actions}><Action disabled={busy} onClick={() => setEditing(review)}>Edit · تعديل</Action><button className={styles.danger} disabled={busy} onClick={() => void withdraw(review)}>Withdraw · سحب</button></div>}
        </article>)}</div> : <WorkspaceState title="No reviews yet" description="Completed appointments that are eligible for a review will appear in the form." />}</div>
      </Surface>
    </div>}
  </Workspace></main>;
}
