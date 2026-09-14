"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/payment-operations.module.css";

type Run = {
  id: string;
  status: string;
  windowStart: string;
  windowEnd: string;
  providerItemCount: number;
  matchedItemCount: number;
  exceptionItemCount: number;
  informationalItemCount: number;
  grossMinor: number;
  feeMinor: number;
  netMinor: number;
  currency: string;
  failureCode: string | null;
  createdAt: string;
};
type Item = {
  id: string;
  runId: string;
  ledgerEntryId: string | null;
  providerBalanceTransactionId: string;
  providerType: string;
  amountMinor: number;
  feeMinor: number;
  netMinor: number;
  expectedAmountMinor: number | null;
  currency: string;
  matchStatus: string;
  reasonCode: string | null;
  providerCreatedAt: string;
  providerAvailableOn: string;
};
type Data = {
  runs: Run[];
  items: Item[];
  provider: { reconciliationReady: boolean; mode: "test" | "live" | null };
  boundaries: { maximumWindowDays: number; maximumProviderItems: number };
};
const localValue = (date: Date) =>
  new Date(date.valueOf() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const money = (minor: number, currency: string, ar: boolean) =>
  new Intl.NumberFormat(ar ? "ar-QA" : "en-QA", {
    style: "currency",
    currency: currency === "mixed" ? "QAR" : currency.toUpperCase(),
    maximumFractionDigits: 2,
  }).format(minor / 100);
const stamp = (value: string, ar: boolean) =>
  new Intl.DateTimeFormat(ar ? "ar-QA" : "en-QA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

export default function PaymentReconciliationPage() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [selected, setSelected] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [{ end, start }] = useState(() => {
    const end = new Date(Date.now() - 5 * 60 * 1000);
    return { end, start: new Date(end.valueOf() - 24 * 60 * 60 * 1000) };
  });
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/payment-reconciliation", {
          cache: "no-store",
        }),
        payload = (await response.json().catch(() => ({}))) as {
          data?: Data;
          message?: string;
        };
      if (response.status === 401) {
        location.assign(
          "/sign-in?redirect_url=%2Fadmin%2Fpayment-reconciliation",
        );
        return;
      }
      if (!response.ok || !payload.data)
        throw new Error(
          payload.message || "Reconciliation workspace is unavailable",
        );
      setData(payload.data);
      setSelected((current) => current || payload.data?.runs[0]?.id || "");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Reconciliation workspace is unavailable",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const run = data?.runs.find((item) => item.id === selected),
    items = data?.items.filter((item) => item.runId === selected) ?? [];
  async function reconcile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/payment-reconciliation", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            windowStart: new Date(String(form.get("start"))).toISOString(),
            windowEnd: new Date(String(form.get("end"))).toISOString(),
          }),
        }),
        payload = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
      if (!response.ok)
        throw new Error(
          payload.message || "Reconciliation could not be completed",
        );
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Reconciliation could not be completed",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "مطابقة مدفوعات Stripe" : "Stripe payment reconciliation"}
      eyebrow={
        ar ? "دليل مالي من المصدر" : "PROVIDER-SOURCED FINANCIAL EVIDENCE"
      }
      summary={
        <><b>{ar?"قراءة ومطابقة فقط":"Read and match only"}</b>
          <span>
            {ar
              ? "قارن معاملات الرصيد مع دفتر كيفايا دون تغيير أي حالة مالية أو تحريك أموال."
              : "Compare provider balance transactions with Qivaya’s ledger without changing financial states or moving money."}
          </span>
          <i>Q</i>
          <p>
            {ar
              ? "لا تنشئ هذه الوحدة دفعات أو تسويات أو تعديلات تلقائية."
              : "This module creates no payouts, settlements, or automatic corrections."}
          </p>
        </>
      }
      actions={
        <>
          <ActionLink href="/admin/finance" variant="quiet">
            ← {ar ? "المالية" : "Finance"}
          </ActionLink>
        </>
      }
      bodyClassName={styles.content}
    >
      {error && (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          <button onClick={() => void load()}>
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      )}
      <section className={styles.control}>
        <div>
          <p>
            {ar
              ? "نافذة مغلقة، بحد أقصى 7 أيام"
              : "COMPLETED WINDOW · MAXIMUM 7 DAYS"}
          </p>
          <h2>
            {ar ? "بدء مطابقة للقراءة فقط" : "Run a read-only reconciliation"}
          </h2>
        </div>
        <form onSubmit={reconcile}>
          <label>
            {ar ? "من" : "From"}
            <input
              name="start"
              type="datetime-local"
              required
              defaultValue={localValue(start)}
            />
          </label>
          <label>
            {ar ? "إلى" : "To"}
            <input
              name="end"
              type="datetime-local"
              required
              defaultValue={localValue(end)}
            />
          </label>
          <button disabled={busy || !data?.provider.reconciliationReady}>
            {busy
              ? ar
                ? "جارٍ المطابقة…"
                : "Reconciling…"
              : ar
                ? "بدء المطابقة"
                : "Run reconciliation"}
          </button>
        </form>
        {!data?.provider.reconciliationReady && (
          <small>
            {ar
              ? "يلزم تفعيل متغير المطابقة بعد إعداد Stripe."
              : "Activate the dedicated reconciliation gate after Stripe configuration is approved."}
          </small>
        )}
      </section>
      {loading ? (
        <div className={styles.state}>Loading reconciliation evidence…</div>
      ) : !data?.runs.length ? (
        <div className={styles.state}>
          <b>
            {ar ? "لا توجد عمليات مطابقة بعد" : "No reconciliation runs yet"}
          </b>
          <span>
            {ar
              ? "ابدأ بنافذة مكتملة بعد تفعيل التكامل."
              : "Start with a completed window after integration activation."}
          </span>
        </div>
      ) : (
        <div className={styles.grid}>
          <aside className={styles.runs}>
            <h2>{ar ? "سجل العمليات" : "Run history"}</h2>
            {data.runs.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelected(item.id)}
                className={selected === item.id ? styles.selected : ""}
              >
                <span>
                  <b>{stamp(item.windowEnd, ar)}</b>
                  <small>
                    {item.providerItemCount} {ar ? "معاملة" : "items"}
                  </small>
                </span>
                <em data-status={item.status}>
                  {item.status.replaceAll("_", " ")}
                </em>
              </button>
            ))}
          </aside>
          <section className={styles.detail}>
            {run && (
              <>
                <div className={styles.detailHead}>
                  <div>
                    <p>{ar ? "نتيجة المطابقة" : "RECONCILIATION RESULT"}</p>
                    <h2>{run.status.replaceAll("_", " ")}</h2>
                    <span>
                      {stamp(run.windowStart, ar)} — {stamp(run.windowEnd, ar)}
                    </span>
                  </div>
                  <em data-status={run.status}>
                    {run.exceptionItemCount} {ar ? "استثناء" : "exceptions"}
                  </em>
                </div>
                <div className={styles.metrics}>
                  <article>
                    <b>{run.matchedItemCount}</b>
                    <span>{ar ? "مطابق" : "Matched"}</span>
                  </article>
                  <article>
                    <b>{run.exceptionItemCount}</b>
                    <span>{ar ? "يتطلب مراجعة" : "Review"}</span>
                  </article>
                  <article>
                    <b>{money(run.grossMinor, run.currency, ar)}</b>
                    <span>{ar ? "الإجمالي" : "Gross"}</span>
                  </article>
                  <article>
                    <b>{money(run.netMinor, run.currency, ar)}</b>
                    <span>{ar ? "الصافي" : "Net"}</span>
                  </article>
                </div>
                <div className={styles.table}>
                  <header>
                    <span>{ar ? "النوع" : "Type"}</span>
                    <span>{ar ? "المطابقة" : "Match"}</span>
                    <span>{ar ? "المبلغ" : "Amount"}</span>
                    <span>{ar ? "الرسوم" : "Fee"}</span>
                    <span>{ar ? "متاح" : "Available"}</span>
                  </header>
                  {items.map((item) => (
                    <article key={item.id}>
                      <span>
                        <b>{item.providerType.replaceAll("_", " ")}</b>
                        <small>{item.providerBalanceTransactionId}</small>
                      </span>
                      <span>
                        <em data-status={item.matchStatus}>
                          {item.matchStatus}
                        </em>
                        <small>
                          {item.reasonCode?.replaceAll("_", " ") ||
                            "ledger matched"}
                        </small>
                      </span>
                      <span>{money(item.amountMinor, item.currency, ar)}</span>
                      <span>{money(item.feeMinor, item.currency, ar)}</span>
                      <time>{stamp(item.providerAvailableOn, ar)}</time>
                    </article>
                  ))}
                  {!items.length && (
                    <div className={styles.noItems}>
                      {ar
                        ? "لا توجد معاملات في هذه النافذة"
                        : "No provider transactions in this window"}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </AdminOperationsWorkspace>
  );
}
