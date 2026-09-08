"use client";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { reyatiDate } from "@/lib/reyati-i18n";
import styles from "@/app/care-operations.module.css";
import { Action, InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Rehearsal = { id: string; rehearsalVersion: string; scenarioCount: number; passedScenarios: number; entriesCreated: number; appointmentsChanged: number; externalMessagesSent: number; result: string; executedAt: string };
type Data = { role: string; metrics: { enabledLocations: number; activeEntries: number; staleEntries: number }; rehearsals: Rehearsal[]; contentVisibility: string; staleFallback: string };

async function request(init?: RequestInit) {
  const response = await fetch("/api/admin/queue", { cache: "no-store", credentials: "same-origin", ...init });
  const payload = await response.json().catch(() => ({})) as { data?: Data; message?: string; error?: string };
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/admin/queue");
    throw new Error("Authentication required");
  }
  if (!response.ok || !payload.data) throw new Error(payload.message || payload.error || "Queue governance is unavailable");
  return payload.data;
}

export default function AdminQueuePage() {
  const { lang } = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    setData(await request());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function rehearse() {
    setBusy(true);
    setError("");
    try {
      await request({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "run_rehearsal" }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to run rehearsal");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content" dir={ar ? "rtl" : "ltr"}><Workspace>
    <PageHeading eyebrow={ar ? "حوكمة تشغيلية مجمعة" : "Aggregate operational governance"} title={ar ? "مراقبة حداثة قائمة الانتظار دون كشف تفاصيل المريض" : "Monitor queue freshness without exposing patient detail"} description={ar ? "تعرض هذه المساحة مؤشرات التشغيل المجمعة فقط." : "This workspace exposes aggregate operational signals only."} />
    <InlineNote icon="shield"><div><b>{ar ? "لا توجد بيانات للمرضى" : "No patient-level data"}</b><p>{data?.contentVisibility || (ar ? "يتم تحميل حدود الرؤية." : "Loading the current visibility boundary.")}</p></div></InlineNote>

    {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ فتح حوكمة قائمة الانتظار" : "Opening queue governance"} description={ar ? "يتم تحميل المقاييس وأدلة البروفات." : "Loading aggregate metrics and rehearsal evidence."} />}
    {!data && error && <WorkspaceState tone="error" title={ar ? "حوكمة قائمة الانتظار غير متاحة" : "Queue governance is unavailable"} description={error} actionLabel={ar ? "إعادة المحاولة" : "Try again"} onAction={() => void load().catch((reason) => setError(reason.message))} />}

    {data && <div className={styles.list}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Surface>
        <SectionHeading title={ar ? "الوضع الحالي" : "Current posture"} description={ar ? "مؤشرات مجمعة دون هوية أو محتوى سريري." : "Aggregate signals without identity or clinical content."} action={<StatusBadge tone={data.metrics.staleEntries ? "warning" : "success"}>{data.metrics.staleEntries ? `${data.metrics.staleEntries} stale` : "Sources current"}</StatusBadge>} />
        <div className={styles.surfaceBody}><div className={styles.metrics}>{Object.entries(data.metrics).map(([key, value]) => <article className={styles.metric} key={key}><b>{value}</b><span>{key.replaceAll(/([A-Z])/g, " $1").toLowerCase()}</span></article>)}</div></div>
      </Surface>

      <div className={styles.grid}>
        <Surface><SectionHeading title={ar ? "التقدير ليس وعداً" : "An estimate is never a promise"} description={ar ? "سياسة البيانات القديمة" : "Stale-data policy"} /><div className={styles.surfaceBody}><p>{ar ? "عندما يصبح المصدر قديماً، تُخفى معلومات الموقع والتأخير وتظهر رسالة محايدة." : "When the configured source becomes stale, position and delay are hidden and neutral guidance replaces them."}</p><InlineNote icon="info"><p>{data.staleFallback}</p></InlineNote></div></Surface>
        <Surface><SectionHeading title={ar ? "عشرة سيناريوهات بلا آثار جانبية" : "Ten scenarios, zero side effects"} description={ar ? "بروفة تشغيلية اصطناعية" : "Synthetic operational rehearsal"} /><div className={styles.surfaceBody}><p>Eligibility, disabled locations, ownership, role scope, transitions, stale fallback, optimistic concurrency and aggregate visibility.</p><Action variant="primary" disabled={busy || data.role !== "platform_admin"} onClick={() => void rehearse()}>{busy ? (ar ? "جارٍ التشغيل…" : "Running…") : (ar ? "تشغيل البروفة" : "Run complete rehearsal")}</Action></div></Surface>
      </div>

      <Surface>
        <SectionHeading title={ar ? "سجل البروفات" : "Rehearsal ledger"} action={<StatusBadge>{data.rehearsals.length}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.rehearsals.length ? <div className={styles.ledger}>{data.rehearsals.map((item) => <article className={styles.ledgerRow} key={item.id}>
          <StatusBadge tone={item.result === "passed" ? "success" : "warning"}>{item.result.toUpperCase()}</StatusBadge>
          <span>{item.passedScenarios}/{item.scenarioCount} scenarios</span>
          <span>{item.entriesCreated} entries · {item.appointmentsChanged} appointment changes · {item.externalMessagesSent} external</span>
          <small>{reyatiDate(item.executedAt, lang, { dateStyle: "medium", timeStyle: "short" })}</small>
        </article>)}</div> : <WorkspaceState title={ar ? "لم يتم تشغيل بروفة بعد" : "No rehearsal has been run yet"} />}</div>
      </Surface>
    </div>}
  </Workspace></main>;
}
