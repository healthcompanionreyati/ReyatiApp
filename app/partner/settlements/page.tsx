"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../../provider/team-access/provider-operations.module.css";
type Statement = {
  id: string;
  periodStart: string;
  periodEnd: string;
  grossMinor: number;
  refundMinor: number;
  commissionMinor: number;
  netMinor: number;
  ledgerReference: string;
  sourceFreshnessAt: string;
  reconciliationStatus: string;
  status: string;
  version: number;
};
type Data = {
  organization: { organizationName: string; role: string };
  statements: Statement[];
  exceptions: Array<{
    statementId: string;
    exceptionCode: string;
    reference: string;
    amountMinor: number | null;
    status: string;
  }>;
};
const init = {
    periodStart: "",
    periodEnd: "",
    gross: "0",
    refund: "0",
    commission: "0",
    ledgerReference: "",
    sourceFreshnessAt: "",
    reconciliationStatus: "matched",
  },
  qar = (n: number) =>
    (n / 100).toLocaleString("en-QA", { style: "currency", currency: "QAR" });
export default function Settlements() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [draft, setDraft] = useState(init),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/partner/settlements", { cache: "no-store" }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load settlements.");
      setData(p.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load settlements.");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/partner/settlements", {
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
  const create = async (e: FormEvent) => {
    e.preventDefault();
    const gross = Math.round(Number(draft.gross) * 100),
      refund = Math.round(Number(draft.refund) * 100),
      commission = Math.round(Number(draft.commission) * 100);
    await post(
      {
        action: "create",
        periodStart: new Date(draft.periodStart).toISOString(),
        periodEnd: new Date(draft.periodEnd).toISOString(),
        grossMinor: gross,
        refundMinor: refund,
        commissionMinor: commission,
        netMinor: gross - refund - commission,
        ledgerReference: draft.ledgerReference,
        sourceFreshnessAt: new Date(draft.sourceFreshnessAt).toISOString(),
        reconciliationStatus: draft.reconciliationStatus,
      },
      "Reference-only settlement draft saved.",
    );
  };
  return (
    <OperationsWorkspace
      role="partner"
      arabic={ar}
      title={ar ? "التسوية والمطابقة" : "Settlement & reconciliation"}
      description={
        ar
          ? "بيانات فترة غير قابلة للتغيير، وحساب صريح، ومراجع سجل، واستثناءات، ومراجعة مستقلة دون تحريك الأموال."
          : "Immutable period statements, explicit arithmetic, ledger references, exception tracking, and independent review—without moving money."
      }
      eyebrow="minimum-data finance evidence"
      actions={
        <>
          <ActionLink href="/partner/onboarding" variant="quiet">
            Onboarding
          </ActionLink>
        </>
      }
    >
      <div className={styles.content}>
        <section className={styles.boundary}>
          <b>{ar ? "سجل فقط، وليس دفعاً" : "Recorded, not paid"}</b>
          <p>
            No gateway, bank, payout, card, IBAN, claims, or clinical content is
            connected. Approval cannot move money.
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
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <span className={styles.eyebrow}>finance maker</span>
                  <h2>{ar ? "مسودة بيان فترة" : "Draft period statement"}</h2>
                </div>
                <span className={styles.role}>{data.organization.role}</span>
              </div>
              <form className={styles.form} onSubmit={create}>
                <label>
                  Period start
                  <input
                    required
                    type="date"
                    value={draft.periodStart}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, periodStart: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Period end
                  <input
                    required
                    type="date"
                    value={draft.periodEnd}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, periodEnd: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Gross QAR
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.gross}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, gross: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Refunds QAR
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.refund}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, refund: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Commission QAR
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.commission}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, commission: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Ledger reference
                  <input
                    required
                    minLength={4}
                    value={draft.ledgerReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        ledgerReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Source freshness
                  <input
                    required
                    type="datetime-local"
                    value={draft.sourceFreshnessAt}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        sourceFreshnessAt: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Reconciliation status
                  <select
                    value={draft.reconciliationStatus}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        reconciliationStatus: e.target.value,
                      }))
                    }
                  >
                    <option>matched</option>
                    <option>exceptions_open</option>
                    <option>source_incomplete</option>
                  </select>
                </label>
                <button className={styles.primary} disabled={busy}>
                  Save private draft
                </button>
              </form>
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل البيانات" : "Statement register"}</h2>
                <span className={styles.role}>{data.statements.length}</span>
              </div>
              {!data.statements.length ? (
                <div className={styles.empty}>
                  No statement has been recorded.
                </div>
              ) : (
                <div className={styles.cards}>
                  {data.statements.map((s) => (
                    <article className={styles.card} key={s.id}>
                      <header>
                        <div>
                          <small>
                            {new Date(s.periodStart).toLocaleDateString()} —{" "}
                            {new Date(s.periodEnd).toLocaleDateString()}
                          </small>
                          <h3>{qar(s.netMinor)} net</h3>
                        </div>
                        <span className={styles.role}>
                          {s.status.replaceAll("_", " ")}
                        </span>
                      </header>
                      <p>
                        Gross {qar(s.grossMinor)} · refunds {qar(s.refundMinor)}{" "}
                        · commission {qar(s.commissionMinor)}
                      </p>
                      <div className={styles.meta}>
                        <span>{s.ledgerReference}</span>
                        <span>{s.reconciliationStatus}</span>
                        <span>money moved: no</span>
                        <span>revision {s.version}</span>
                      </div>
                      {["draft", "returned"].includes(s.status) && (
                        <div className={styles.actions}>
                          <button
                            className={styles.secondary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "add_exception",
                                  statementId: s.id,
                                  exceptionCode: "manual_reconciliation",
                                  reference: `exception_${s.id.slice(0, 8)}`,
                                  amountMinor: null,
                                },
                                "Reconciliation exception recorded.",
                              )
                            }
                          >
                            Add exception
                          </button>
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "submit",
                                  statementId: s.id,
                                  version: s.version,
                                },
                                "Submitted for independent platform review.",
                              )
                            }
                          >
                            Submit for review
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </OperationsWorkspace>
  );
}
