"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
type Data = {
  role: string;
  metrics: Record<string, number>;
  rehearsals: Array<{
    id: string;
    result: string;
    scenarioCount: number;
    passedScenarios: number;
  }>;
  runtime: Record<string, boolean>;
};
async function api(init?: RequestInit) {
  const r = await fetch("/api/admin/waitlist", {
      cache: "no-store",
      credentials: "same-origin",
      ...init,
    }),
    p = (await r.json().catch(() => ({}))) as {
      data?: unknown;
      error?: string;
    };
  if (!r.ok || !p.data) throw Error(p.error || "Unavailable");
  return p.data;
}
export default function AdminWaitlist() {
  const { lang } = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData((await api()) as Data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function run() {
    setBusy(true);
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_rehearsal" }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar ? "الاختيار البشري. موافقة المريض." : "Human offer. Patient choice."
      }
      eyebrow="FAIRNESS BEFORE AUTOMATION"
      summary={
        <>
          <p>
            Aggregate lifecycle signals only. No patient identities or slot
            details.
          </p>
        </>
      }
      bodyClassName="wait-work"
    >
      {error && <div className="experience-alert error">{error}</div>}
      <div className="wait-metrics">
        {data &&
          Object.entries(data.metrics).map(([k, v]) => (
            <article key={k}>
              <b>{v}</b>
              <span>{k}</span>
            </article>
          ))}
      </div>
      <div className="wait-govern">
        <article>
          <h2>Runtime boundaries</h2>
          {Object.entries(data?.runtime ?? {}).map(([k, v]) => (
            <p key={k}>
              <b>×</b>
              {k.replaceAll(/([A-Z])/g, " $1")}
              <span>{v ? "ACTIVE" : "GATED"}</span>
            </p>
          ))}
        </article>
        <article>
          <h2>Ten synthetic scenarios</h2>
          <ul>
            <li>Patient and provider ownership</li>
            <li>Published service validation</li>
            <li>Manual offer and expiry</li>
            <li>Acceptance-time availability recheck</li>
            <li>Zero requests, offers, bookings, or external messages</li>
          </ul>
          <button
            disabled={busy || data?.role !== "platform_admin"}
            onClick={() => void run()}
          >
            Run complete rehearsal
          </button>
        </article>
      </div>
      <section className="wait-ledger">
        <h2>Rehearsal ledger</h2>
        {data?.rehearsals.map((x) => (
          <p key={x.id}>
            <b>{x.result.toUpperCase()}</b>
            <span>
              {x.passedScenarios}/{x.scenarioCount} scenarios · 0 side effects
            </span>
          </p>
        ))}
      </section>
    </AdminOperationsWorkspace>
  );
}
