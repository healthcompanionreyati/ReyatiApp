"use client";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { reyatiDate } from "@/lib/reyati-i18n";
import styles from "@/app/care-operations.module.css";
import { Action, InlineNote, PageHeading, SectionHeading, StatusBadge, Surface, Workspace, WorkspaceState } from "@/app/ui/Workspace";

type Entry = { id: string; patientName: string; facilityName: string; appointmentStart: string; status: string; queuePosition: number | null; delayMinutes: number | null; sourceLabel: string; sourceUpdatedAt: string; freshness: string; version: number };
type Location = { id: string | null; serviceLocationId: string; facilityName: string; enabled: boolean | null; sourceLabel: string | null; staleAfterSeconds: number | null };
type Data = { entries: Entry[]; locations: Location[]; operatorBoundary: string };

async function request(init?: RequestInit) {
  const response = await fetch("/api/provider/queue", { cache: "no-store", credentials: "same-origin", ...init });
  const payload = await response.json().catch(() => ({})) as { data?: Data; message?: string; error?: string };
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/provider/queue");
    throw new Error("Authentication required");
  }
  if (!response.ok || !payload.data) throw new Error(payload.message || payload.error || "Queue operations are unavailable");
  return payload.data;
}

export default function ProviderQueuePage() {
  const { lang } = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    setData(await request());
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load().catch((reason) => setError(reason.message)));
  }, [load]);

  async function update(entry: Entry, action: "update_status" | "refresh_estimate", form: HTMLFormElement) {
    const values = new FormData(form);
    setBusy(entry.id);
    setError("");
    try {
      await request({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, entryId: entry.id, version: entry.version, status: values.get("status"), queuePosition: values.get("position"), delayMinutes: values.get("delay") }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update queue");
    } finally {
      setBusy("");
    }
  }

  async function configure(item: Location, form: HTMLFormElement) {
    const values = new FormData(form);
    setBusy(item.serviceLocationId);
    setError("");
    try {
      await request({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "configure_location", serviceLocationId: item.serviceLocationId, enabled: values.get("enabled") === "on", sourceLabel: values.get("source"), staleAfterSeconds: values.get("stale"), checkInOpenMinutes: 90, checkInCloseMinutes: 30 }) });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to configure location");
    } finally {
      setBusy("");
    }
  }

  return <main id="main-content" dir={ar ? "rtl" : "ltr"}><Workspace>
    <PageHeading eyebrow={ar ? "تحكم مقدم الرعاية والاستقبال" : "Provider and reception control"} title={ar ? "قائمة انتظار مباشرة وموثوقة" : "A live queue with a clear source"} description={ar ? "راجع حالة الوصول وحداثة المصدر قبل إعطاء أي تقدير للمريض." : "Review check-in status and source freshness before giving a patient an estimate."} />
    <InlineNote icon="info"><div><b>{ar ? "حدود المشغل" : "Operator boundary"}</b><p>{data?.operatorBoundary || (ar ? "يتم تحميل حدود الوصول الخاصة بهذا الحساب." : "Loading the access boundary for this account.")}</p></div></InlineNote>

    {!data && !error && <WorkspaceState tone="loading" title={ar ? "جارٍ فتح قائمة الانتظار" : "Opening the live queue"} description={ar ? "يتم تحميل الإدخالات والمواقع المصرح بها." : "Loading authorized entries and locations."} />}
    {!data && error && <WorkspaceState tone="error" title={ar ? "قائمة الانتظار غير متاحة" : "The live queue is unavailable"} description={error} actionLabel={ar ? "إعادة المحاولة" : "Try again"} onAction={() => void load().catch((reason) => setError(reason.message))} />}

    {data && <div className={styles.list}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Surface>
        <SectionHeading title={ar ? "قائمة الانتظار الحالية" : "Current queue"} description={ar ? "تحديثات التشغيل مرتبطة بالمصدر والإصدار." : "Operational updates remain tied to their source and version."} action={<StatusBadge tone={data.entries.some((entry) => entry.freshness === "stale") ? "warning" : "success"}>{data.entries.length} {ar ? "إدخالات" : "entries"}</StatusBadge>} />
        <div className={styles.surfaceBody}>{data.entries.length ? <div className={styles.list}>{data.entries.map((item) => <article className={styles.queueRow} key={item.id}>
          <div><b>{item.patientName}</b><small>{item.facilityName} · {reyatiDate(item.appointmentStart, lang, { timeStyle: "short" })}</small></div>
          <div><small>{ar ? "الحالة" : "Status"}</small><b>{item.status.replaceAll("_", " ")}</b></div>
          <div><small>{ar ? "حداثة المصدر" : "Freshness"}</small><StatusBadge tone={item.freshness === "stale" ? "warning" : "success"}>{item.freshness}</StatusBadge></div>
          <form className={styles.controls} onSubmit={(event) => { event.preventDefault(); void update(item, "update_status", event.currentTarget); }}>
            <label>{ar ? "حالة القائمة" : "Queue status"}<select name="status" defaultValue={item.status}><option value="checked_in">Checked in</option><option value="waiting">Waiting</option><option value="called">Called</option><option value="in_service">In service</option><option value="completed">Completed</option><option value="no_show">No show</option><option value="cancelled">Cancelled</option></select></label>
            <label>{ar ? "الموضع" : "Position"}<input name="position" type="number" min="1" max="999" placeholder="#" defaultValue={item.queuePosition ?? ""} /></label>
            <label>{ar ? "التأخير بالدقائق" : "Delay minutes"}<input name="delay" type="number" min="0" max="480" placeholder="min" defaultValue={item.delayMinutes ?? ""} /></label>
            <Action type="submit" variant="primary" disabled={!!busy}>{ar ? "حفظ" : "Save"}</Action>
            <Action disabled={!!busy} onClick={(event) => void update(item, "refresh_estimate", event.currentTarget.form!)}>{ar ? "تحديث الوقت" : "Refresh estimate"}</Action>
          </form>
        </article>)}</div> : <WorkspaceState title={ar ? "لا يوجد مرضى في قائمة الانتظار" : "No patients are currently in the queue"} />}</div>
      </Surface>

      <Surface>
        <SectionHeading title={ar ? "تفعيل تسجيل الوصول حسب الموقع" : "Location check-in controls"} description={ar ? "يمكن لمالك المؤسسة أو المسؤول فقط تغيير هذه الإعدادات." : "Only an organization owner or administrator can change these settings."} action={<StatusBadge>{data.locations.length} {ar ? "مواقع" : "locations"}</StatusBadge>} />
        <div className={styles.surfaceBody}><div className={styles.settings}>{data.locations.map((item) => <form className={styles.settingRow} key={item.serviceLocationId} onSubmit={(event) => { event.preventDefault(); void configure(item, event.currentTarget); }}>
          <div><b>{item.facilityName}</b><small data-qv-identifier>{item.serviceLocationId}</small></div>
          <label>{ar ? "مفعّل" : "Enabled"}<input name="enabled" type="checkbox" defaultChecked={item.enabled ?? false} /></label>
          <label>{ar ? "المصدر" : "Source"}<input name="source" defaultValue={item.sourceLabel ?? "Reception desk"} /></label>
          <label>{ar ? "قديم بعد (ث)" : "Stale after (s)"}<input name="stale" type="number" min="60" max="1800" defaultValue={item.staleAfterSeconds ?? 300} /></label>
          <Action type="submit" variant="primary" disabled={!!busy}>{ar ? "حفظ الإعدادات" : "Save settings"}</Action>
        </form>)}</div></div>
      </Surface>
    </div>}
  </Workspace></main>;
}
