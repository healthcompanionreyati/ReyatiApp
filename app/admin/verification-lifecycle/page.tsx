"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../../provider/credentials/verification-lifecycle.module.css";
type Item = {
  id: string;
  status: string;
  version: number;
  organizationId: string;
  preparedByUserId: string;
  expiresAt: string;
  affectedServiceCount: number;
  affectedProviderCount?: number;
  authorityName: string;
  licenceReference?: string;
  registrationReference?: string;
  specialtyScope?: string;
  verificationKind?: string;
};
type Data = {
  role: string;
  aggregateOnly: boolean;
  credentialMetrics: Record<string, number>;
  organizationMetrics: Record<string, number>;
  credentials: Item[];
  organizations: Item[];
  rehearsals: Array<{
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const label = (v: string) => v.replaceAll("_", " ");
export default function VerificationLifecycleGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/verification-lifecycle", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        window.location.assign(
          "/sign-in?redirect_url=/admin/verification-lifecycle",
        );
        return;
      }
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load verification governance.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load verification governance.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, message: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/verification-lifecycle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw new Error(p.message ?? "Action failed.");
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };
  const review = (resourceType: string, item: Item, decision: string) =>
    post(
      {
        action: "review",
        resourceType,
        submissionId: item.id,
        version: item.version,
        decision,
        reasonCode:
          decision === "approve"
            ? "evidence_reviewed"
            : decision === "clarify"
              ? "clarification_required"
              : decision === "suspend"
                ? "expiry_or_scope_concern"
                : decision === "reinstate"
                  ? "replacement_evidence_reviewed"
                  : "evidence_not_sufficient",
      },
      ar
        ? "تم تسجيل القرار دون أي تغيير تشغيلي."
        : "Decision recorded with no runtime change.",
    );
  const metricTotal = (value: Record<string, number>) =>
    Object.values(value).reduce((a, b) => a + b, 0);
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar ? "حوكمة دورة حياة التحقق" : "Verification lifecycle governance"
      }
      description={
        ar
          ? "مراجعة اعتماد مقدمي الرعاية والمؤسسات والمواقع، وإدارة التوضيح والانتهاء والتعليق وإعادة التحقق بسجل لا يغيّر التشغيل تلقائياً."
          : "Review provider, organization and location evidence; govern clarification, expiry, suspension and re-verification without automatic operational mutation."
      }
      eyebrow={
        ar ? "مراجعة مستقلة وأثر واضح" : "INDEPENDENT REVIEW & EXPLICIT IMPACT"
      }
      actions={
        <>
          <ActionLink href="/admin/verification" variant="quiet">
            {ar ? "التحقق الأساسي" : "Initial verification"}
          </ActionLink>
        </>
      }
    >
      <div className={styles.content}>
        <section className={styles.boundary}>
          <b>{ar ? "فصل الصلاحيات" : "Separation of duties"}</b>
          <p>
            {ar
              ? "لا يستطيع المؤلف مراجعة سجله. قرارات الموافقة والتعليق وإعادة التحقق مسجلة فقط وتتطلب تنفيذاً تشغيلياً منفصلاً ومصرحاً."
              : "Authors cannot review their own records. Approval, suspension and reinstatement are evidence records only and require separate authorized operational fulfilment."}
          </p>
        </section>
        {notice && <div className={styles.notice}>{notice}</div>}
        {error && (
          <div className={styles.error} role="alert">
            {error} <button onClick={() => void load()}>Retry</button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>{ar ? "موقف التحقق" : "Verification posture"}</h2>
                  <p>
                    {label(data.role)} ·{" "}
                    {data.aggregateOnly
                      ? ar
                        ? "مؤشرات مجمعة فقط"
                        : "aggregate only"
                      : ar
                        ? "سجل المراجعة"
                        : "review register"}
                  </p>
                </div>
              </div>
              <div className={styles.metrics}>
                <div className={styles.metric}>
                  <span>{ar ? "اعتمادات" : "Credentials"}</span>
                  <b>{metricTotal(data.credentialMetrics)}</b>
                </div>
                <div className={styles.metric}>
                  <span>
                    {ar ? "مؤسسات ومواقع" : "Organizations & locations"}
                  </span>
                  <b>{metricTotal(data.organizationMetrics)}</b>
                </div>
                <div className={styles.metric}>
                  <span>{ar ? "بانتظار المراجعة" : "Pending review"}</span>
                  <b>
                    {(data.credentialMetrics.pending_review ?? 0) +
                      (data.organizationMetrics.pending_review ?? 0)}
                  </b>
                </div>
                <div className={styles.metric}>
                  <span>{ar ? "معلّقة/منتهية" : "Suspended / expired"}</span>
                  <b>
                    {(data.credentialMetrics.suspended ?? 0) +
                      (data.credentialMetrics.expired ?? 0) +
                      (data.organizationMetrics.suspended ?? 0) +
                      (data.organizationMetrics.expired ?? 0)}
                  </b>
                </div>
              </div>
            </section>
            {!data.aggregateOnly && (
              <div className={styles.split}>
                <Register
                  title={ar ? "اعتمادات مقدمي الرعاية" : "Provider credentials"}
                  items={data.credentials}
                  type="credential"
                  busy={busy}
                  review={review}
                />
                <Register
                  title={ar ? "المؤسسات والمواقع" : "Organizations & locations"}
                  items={data.organizations}
                  type="organization_location"
                  busy={busy}
                  review={review}
                />
              </div>
            )}
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>
                    {ar
                      ? "بروفة ضمان اصطناعية"
                      : "Synthetic assurance rehearsal"}
                  </h2>
                  <p>
                    {ar
                      ? "32 سيناريو، دون تغيير ملفات أو نشر أو إرسال خارجي أو رفع ملفات."
                      : "32 scenarios with zero profile, facility, service, publication, external-request or file-upload effects."}
                  </p>
                </div>
                <button
                  className={styles.primary}
                  disabled={busy}
                  onClick={() =>
                    void post(
                      { action: "rehearse" },
                      ar
                        ? "نجحت البروفة من دون أثر تشغيلي."
                        : "Rehearsal passed with zero operational side effects.",
                    )
                  }
                >
                  {ar ? "تشغيل البروفة" : "Run rehearsal"}
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </AdminOperationsWorkspace>
  );
}
function Register({
  title,
  items,
  type,
  busy,
  review,
}: {
  title: string;
  items: Item[];
  type: string;
  busy: boolean;
  review: (type: string, item: Item, decision: string) => Promise<void>;
}) {
  return (
    <section className={styles.panel}>
      <div className={styles.head}>
        <h2>{title}</h2>
        <span className={styles.badge}>{items.length}</span>
      </div>
      {!items.length ? (
        <div className={styles.empty}>No submissions</div>
      ) : (
        <div className={styles.cards}>
          {items.map((item) => (
            <article className={styles.card} key={item.id}>
              <header>
                <div>
                  <small>
                    {item.verificationKind
                      ? label(item.verificationKind)
                      : item.authorityName}
                  </small>
                  <h3>
                    {item.specialtyScope ??
                      item.registrationReference ??
                      item.licenceReference}
                  </h3>
                </div>
                <span className={styles.badge}>{label(item.status)}</span>
              </header>
              <div className={styles.meta}>
                <span>
                  expires {new Date(item.expiresAt).toLocaleDateString()}
                </span>
                <span>{item.affectedProviderCount ?? 1} provider(s)</span>
                <span>{item.affectedServiceCount} service(s)</span>
                <span>runtime changed: no</span>
              </div>
              <div className={styles.actions}>
                {item.status === "pending_review" && (
                  <>
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => void review(type, item, "approve")}
                    >
                      Record approval
                    </button>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() => void review(type, item, "clarify")}
                    >
                      Request clarification
                    </button>
                    <button
                      className={styles.danger}
                      disabled={busy}
                      onClick={() => void review(type, item, "reject")}
                    >
                      Reject
                    </button>
                  </>
                )}
                {["approved_recorded", "reinstated_recorded"].includes(
                  item.status,
                ) && (
                  <button
                    className={styles.danger}
                    disabled={busy}
                    onClick={() => void review(type, item, "suspend")}
                  >
                    Record suspension
                  </button>
                )}
                {["suspended", "expired"].includes(item.status) && (
                  <button
                    className={styles.primary}
                    disabled={busy}
                    onClick={() => void review(type, item, "reinstate")}
                  >
                    Record reinstatement
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
