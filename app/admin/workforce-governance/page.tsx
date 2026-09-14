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
  preparedByUserId: string;
  staffReference?: string;
  workforceCategory?: string;
  credentialReference?: string;
  scopeLabel?: string;
  privilegeCode?: string;
  supervisionLevel?: string;
  effectiveTo?: string;
  expiresAt?: string;
  affectedPrivilegeCount?: number;
};
type Data = {
  role: string;
  aggregateOnly: boolean;
  credentialMetrics: Record<string, number>;
  privilegeMetrics: Record<string, number>;
  credentials: Item[];
  privileges: Item[];
  rehearsals: Array<{
    result: string;
    scenarioCount: number;
    executedAt: string;
  }>;
};
const label = (v: string) => v.replaceAll("_", " ");
export default function WorkforceGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/admin/workforce-governance", {
          cache: "no-store",
        }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (r.status === 401) {
        location.assign("/sign-in?redirect_url=/admin/workforce-governance");
        return;
      }
      if (!r.ok || !p.data)
        throw Error(p.message ?? "Unable to load workforce governance.");
      setData(p.data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load workforce governance.",
      );
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function post(body: Record<string, unknown>, message: string) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/workforce-governance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        p = (await r.json()) as { message?: string };
      if (!r.ok) throw Error(p.message ?? "Action failed.");
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }
  const total = (m: Record<string, number>) =>
    Object.values(m).reduce((a, b) => a + b, 0);
  const review = (resourceType: string, item: Item, decision: string) =>
    post(
      {
        action: "review",
        resourceType,
        resourceId: item.id,
        version: item.version,
        decision,
        reasonCode:
          decision === "approve"
            ? "scope_and_evidence_reviewed"
            : decision === "clarify"
              ? "clarification_required"
              : decision === "suspend"
                ? "credential_or_scope_concern"
                : decision === "reinstate"
                  ? "replacement_evidence_reviewed"
                  : decision === "revoke"
                    ? "authorization_withdrawn"
                    : "revision_required",
      },
      "Decision recorded; no runtime credential, role, privilege, or record access changed.",
    );
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={
        ar
          ? "حوكمة القوى العاملة والصلاحيات"
          : "Workforce & privilege governance"
      }
      description={
        ar
          ? "مراجعة مستقلة لاعتمادات الفئات المهنية والصلاحيات المحددة بالموقع والخدمة والإشراف والفترة، مع تعليق وإعادة وتفويض قابل للإلغاء."
          : "Independent review of professional-category credentials and location-, service-, supervision-, and time-bounded privileges, with suspension, reinstatement, and revocation records."
      }
      eyebrow={
        ar
          ? "الثقة المهنية والتفويض المقيد"
          : "WORKFORCE TRUST & BOUNDED DELEGATION"
      }
      actions={
        <>
          <ActionLink href="/admin/verification-lifecycle" variant="quiet">
            {ar ? "دورة التحقق" : "Verification lifecycle"}
          </ActionLink>
        </>
      }
    >
      <div className={styles.content}>
        <section className={styles.boundary}>
          <b>{ar ? "حوكمة دون منح وصول" : "Governance without access grant"}</b>
          <p>
            {ar
              ? "كل القرارات سجلات أدلة فقط. لا تغير العضويات أو الأدوار أو وصول السجلات أو بيانات الاعتماد التشغيلية."
              : "Every decision is an evidence record only. Memberships, roles, patient-record access, and runtime credentials remain unchanged."}
          </p>
        </section>
        {notice && <div className={styles.notice}>{notice}</div>}
        {error && (
          <div className={styles.error} role="alert">
            {error}
            <button type="button" onClick={() => void load()}>
              Retry
            </button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.panel}>
              <div className={styles.head}>
                <div>
                  <h2>{ar ? "موقف القوى العاملة" : "Workforce posture"}</h2>
                  <p>
                    {label(data.role)} ·{" "}
                    {data.aggregateOnly
                      ? "aggregate only"
                      : "independent review register"}
                  </p>
                </div>
              </div>
              <div className={styles.metrics}>
                <div className={styles.metric}>
                  <span>Credentials</span>
                  <b>{total(data.credentialMetrics)}</b>
                </div>
                <div className={styles.metric}>
                  <span>Privileges</span>
                  <b>{total(data.privilegeMetrics)}</b>
                </div>
                <div className={styles.metric}>
                  <span>Pending review</span>
                  <b>
                    {(data.credentialMetrics.pending_review ?? 0) +
                      (data.privilegeMetrics.pending_review ?? 0)}
                  </b>
                </div>
                <div className={styles.metric}>
                  <span>Suspended / revoked</span>
                  <b>
                    {(data.credentialMetrics.suspended_recorded ?? 0) +
                      (data.credentialMetrics.revoked_recorded ?? 0) +
                      (data.privilegeMetrics.suspended_recorded ?? 0) +
                      (data.privilegeMetrics.revoked_recorded ?? 0)}
                  </b>
                </div>
              </div>
            </section>
            {!data.aggregateOnly && (
              <div className={styles.split}>
                <Register
                  title={
                    ar ? "اعتمادات القوى العاملة" : "Workforce credentials"
                  }
                  type="credential"
                  items={data.credentials}
                  busy={busy}
                  review={review}
                />
                <Register
                  title={ar ? "الصلاحيات السريرية" : "Clinical privileges"}
                  type="privilege"
                  items={data.privileges}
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
                      ? "36 سيناريو، دون تغيير اعتماد أو صلاحية أو دور أو وصول أو طلب خارجي."
                      : "36 scenarios with zero credential, privilege, role, access, or external-request effects."}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={busy}
                  onClick={() =>
                    void post(
                      { action: "rehearse" },
                      "36-scenario rehearsal passed with zero operational effects.",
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
  type,
  items,
  busy,
  review,
}: {
  title: string;
  type: string;
  items: Item[];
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
        <div className={styles.empty}>No records</div>
      ) : (
        <div className={styles.cards}>
          {items.map((item) => (
            <article className={styles.card} key={item.id}>
              <header>
                <div>
                  <small>
                    {item.staffReference ??
                      label(item.supervisionLevel ?? "privilege")}
                  </small>
                  <h3>
                    {item.scopeLabel ??
                      label(
                        item.privilegeCode ??
                          item.workforceCategory ??
                          "record",
                      )}
                  </h3>
                </div>
                <span className={styles.badge}>{label(item.status)}</span>
              </header>
              <div className={styles.meta}>
                <span>revision {item.version}</span>
                <span>runtime change: no</span>
                <span>record access: no</span>
              </div>
              <div className={styles.actions}>
                {item.status === "pending_review" && (
                  <>
                    <button
                      type="button"
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => void review(type, item, "approve")}
                    >
                      Record approval
                    </button>
                    <button
                      type="button"
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() => void review(type, item, "clarify")}
                    >
                      Clarify
                    </button>
                    <button
                      type="button"
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() => void review(type, item, "return")}
                    >
                      Return
                    </button>
                  </>
                )}
                {["approved_recorded", "reinstated_recorded"].includes(
                  item.status,
                ) && (
                  <>
                    <button
                      type="button"
                      className={styles.danger}
                      disabled={busy}
                      onClick={() => void review(type, item, "suspend")}
                    >
                      Record suspension
                    </button>
                    <button
                      type="button"
                      className={styles.danger}
                      disabled={busy}
                      onClick={() => void review(type, item, "revoke")}
                    >
                      Record revocation
                    </button>
                  </>
                )}
                {item.status === "suspended_recorded" && (
                  <button
                    type="button"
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
