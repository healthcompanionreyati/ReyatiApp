"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import s from "@/app/care-operations.module.css";
type Data = {
  role: string;
  metrics: Record<string, number>;
  openConcerns: number;
  boundaries: Record<string, boolean>;
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    passedScenarios: number;
    externalMessagesSent: number;
    locationEventsCreated: number;
  }>;
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/home-care", {
      cache: "no-store",
      credentials: "same-origin",
      ...init,
    }),
    payload = (await response.json().catch(() => ({}))) as {
      data?: unknown;
      error?: string;
      message?: string;
    };
  if (!response.ok || payload.data === undefined)
    throw Error(
      payload.message || payload.error || "Home-care governance unavailable",
    );
  return payload.data;
}
export default function AdminHomeCare() {
  const { lang } = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData((await api()) as Data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function rehearse() {
    setBusy(true);
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_rehearsal" }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rehearsal unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "اعتماد واضح. تصعيد مضبوط."
          : "Approved supply. Controlled escalation."
      }
      description="Monitor aggregate fulfilment, credential boundaries, safety holds, and zero-side-effect rehearsals without viewing patient or worker-sensitive content."
      eyebrow="TRUST AT THE DOORSTEP"
      summary={
        <>
          <p>
            Aggregate lifecycle and safety signals only. Patient addresses,
            intake details, and worker credentials are not exposed here.
          </p>
        </>
      }
      bodyClassName={s.work}
    >
      {error && <div className={s.alert}>{error}</div>}
      <div className={s.metricGrid}>
        <article>
          <b>{data?.openConcerns ?? 0}</b>
          <span>open safety concerns</span>
        </article>
        {Object.entries(data?.metrics ?? {})
          .slice(0, 9)
          .map(([status, value]) => (
            <article key={status}>
              <b>{value}</b>
              <span>{status.replaceAll("_", " ")}</span>
            </article>
          ))}
      </div>
      <div className={s.governance}>
        <article>
          <h2>Runtime boundaries</h2>
          {Object.entries(data?.boundaries ?? {}).map(([key, value]) => (
            <p className={s.boundary} key={key}>
              {key.replaceAll(/([A-Z])/g, " $1")}
              <b>{value ? "ENFORCED" : "GATED"}</b>
            </p>
          ))}
        </article>
        <article>
          <h2>12-scenario synthetic rehearsal</h2>
          <ul>
            <li>Approved organization and service visibility</li>
            <li>Credential and category assignment checks</li>
            <li>Legal lifecycle transition matrix</li>
            <li>Identity mismatch and safety hold escalation</li>
            <li>Limited professional identity disclosure</li>
            <li>Zero external messages and location events</li>
          </ul>
          <button
            className={s.primary}
            disabled={busy || data?.role !== "platform_admin"}
            onClick={() => void rehearse()}
          >
            Run complete rehearsal
          </button>
        </article>
      </div>
      <section className={`${s.card} ${s.list}`}>
        <h2>Rehearsal ledger</h2>
        {data?.rehearsals.map((item) => (
          <p key={item.id}>
            <b>{item.result.toUpperCase()}</b> · {item.passedScenarios}/
            {item.scenarioCount} scenarios · {item.externalMessagesSent}{" "}
            external messages · {item.locationEventsCreated} location events
          </p>
        ))}
        {data && !data.rehearsals.length && <p>No rehearsal recorded yet.</p>}
      </section>
    </AdminOperationsWorkspace>
  );
}
