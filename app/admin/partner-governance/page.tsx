"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../../provider/team-access/provider-operations.module.css";
type Profile = {
  id: string;
  partnerType: string;
  registrationReference: string;
  licenceReference: string;
  status: string;
  version: number;
};
type Statement = {
  id: string;
  periodStart: string;
  periodEnd: string;
  netMinor: number;
  ledgerReference: string;
  reconciliationStatus: string;
  status: string;
  version: number;
};
type Data = {
  role: string;
  aggregateOnly: boolean;
  profiles: Profile[];
  statements: Statement[];
  profileMetrics: Record<string, number>;
  settlementMetrics: Record<string, number>;
  rehearsals: Array<{
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const label = (v: string) => v.replaceAll("_", " ");
export default function PartnerGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/partner-governance", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load partner governance.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load partner governance.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/partner-governance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw new Error(p.message ?? "Action failed.");
      setMessage(ok);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "حوكمة الشركاء والتسوية" : "Partner & settlement governance"}
      description="Independent review of minimum-data onboarding and recorded-only settlement evidence."
      eyebrow="separated partner oversight"
      summary={
        <>
          <a className={styles.secondary} href="/admin">
            Admin home
          </a>
        </>
      }
      bodyClassName={styles.admin}
    >
      <section className={styles.boundary}>
        <b>{data?.role ?? "governance"}</b>
        <p>
          No external verification, organization activation, role grant, money
          movement, payment credential, or clinical-data access.
        </p>
      </section>
      {message && <div className={styles.message}>{message}</div>}
      {error && (
        <div className={styles.error} role="alert">
          {error}
          <button onClick={() => void load()}>Retry</button>
        </div>
      )}
      {data && (
        <>
          <div className={styles.split}>
            <section className={styles.panel}>
              <h2>Onboarding lifecycle</h2>
              <div className={styles.metrics}>
                {Object.entries(data.profileMetrics).map(([k, v]) => (
                  <article key={k}>
                    <b>{v}</b>
                    <span>{label(k)}</span>
                  </article>
                ))}
              </div>
            </section>
            <section className={styles.panel}>
              <h2>Settlement lifecycle</h2>
              <div className={styles.metrics}>
                {Object.entries(data.settlementMetrics).map(([k, v]) => (
                  <article key={k}>
                    <b>{v}</b>
                    <span>{label(k)}</span>
                  </article>
                ))}
              </div>
            </section>
          </div>
          {data.aggregateOnly ? (
            <section className={styles.panel}>
              <div className={styles.empty}>
                Aggregate-only auditor view. Partner references and financial
                statement details are withheld.
              </div>
            </section>
          ) : (
            <>
              <section className={styles.panel}>
                <div className={styles.head}>
                  <h2>Partner profiles awaiting action</h2>
                  <span className={styles.role}>{data.profiles.length}</span>
                </div>
                <div className={styles.cards}>
                  {data.profiles.map((p) => (
                    <article className={styles.card} key={p.id}>
                      <header>
                        <div>
                          <small>{p.registrationReference}</small>
                          <h3>{label(p.partnerType)}</h3>
                        </div>
                        <span className={styles.role}>{label(p.status)}</span>
                      </header>
                      <div className={styles.meta}>
                        <span>licence {p.licenceReference}</span>
                        <span>revision {p.version}</span>
                      </div>
                      {p.status === "pending_review" && (
                        <div className={styles.actions}>
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "review_profile",
                                  decision: "approve",
                                  profileId: p.id,
                                  version: p.version,
                                },
                                "Partner approval recorded without activation.",
                              )
                            }
                          >
                            Approve record
                          </button>
                          <button
                            className={styles.secondary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "review_profile",
                                  decision: "return",
                                  reasonCode: "evidence_revision",
                                  profileId: p.id,
                                  version: p.version,
                                },
                                "Profile returned.",
                              )
                            }
                          >
                            Return
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
              <section className={styles.panel}>
                <div className={styles.head}>
                  <h2>Settlement statements awaiting action</h2>
                  <span className={styles.role}>{data.statements.length}</span>
                </div>
                <div className={styles.cards}>
                  {data.statements.map((s) => (
                    <article className={styles.card} key={s.id}>
                      <header>
                        <div>
                          <small>{s.ledgerReference}</small>
                          <h3>
                            QAR {(s.netMinor / 100).toFixed(2)} recorded net
                          </h3>
                        </div>
                        <span className={styles.role}>{label(s.status)}</span>
                      </header>
                      <p>
                        {s.reconciliationStatus} · revision {s.version} · money
                        moved: no
                      </p>
                      {s.status === "pending_review" && (
                        <div className={styles.actions}>
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "review_statement",
                                  decision: "approve",
                                  statementId: s.id,
                                  version: s.version,
                                },
                                "Settlement evidence approved; no payout created.",
                              )
                            }
                          >
                            Approve record
                          </button>
                          <button
                            className={styles.secondary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "review_statement",
                                  decision: "return",
                                  reasonCode: "reconciliation_revision",
                                  statementId: s.id,
                                  version: s.version,
                                },
                                "Statement returned.",
                              )
                            }
                          >
                            Return
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}
          <section className={styles.panel}>
            <div className={styles.head}>
              <div>
                <h2>Zero-side-effect rehearsal</h2>
                <p className={styles.muted}>
                  32 synthetic onboarding, role-scope, arithmetic, exception,
                  separation, and review scenarios.
                </p>
              </div>
              <button
                className={styles.primary}
                disabled={busy}
                onClick={() =>
                  void post(
                    { action: "rehearse" },
                    "32-scenario rehearsal passed.",
                  )
                }
              >
                Run rehearsal
              </button>
            </div>
          </section>
        </>
      )}
    </AdminOperationsWorkspace>
  );
}
