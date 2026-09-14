"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";

/* eslint-disable react-hooks/set-state-in-effect -- initial request resolves asynchronously */
import { useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "@/app/care-operations.module.css";
type Data = {
  role: string;
  metrics: Record<string, number>;
  items: {
    id: string;
    organizationName: string;
    facilityName: string;
    nameEn: string;
    nameAr: string;
    descriptionEn: string;
    descriptionAr: string;
    status: string;
    version: number;
    makerCheckerSatisfied: boolean;
    sourceUpdatedAt: string;
  }[];
  rehearsals: {
    id: string;
    result: string;
    scenarioCount: number;
    executedAt: string;
  }[];
};
async function call(body?: unknown) {
  const response = await fetch(
    "/api/admin/facility-directory",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const value = (await response.json()) as {
    data?: unknown;
    message?: string;
    error?: string;
  };
  if (!response.ok || !value.data)
    throw new Error(value.message || value.error || "Request failed");
  return value.data;
}
export default function FacilityGovernance() {
  const [lang] = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [reasons, setReasons] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      setData((await call()) as Data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function act(body: Record<string, unknown>, message: string) {
    try {
      setBusy(true);
      setError("");
      await call(body);
      setNotice(message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  const auditor = data?.role === "security_auditor";
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "دليل المنشآت" : "Facility directory"}
      description={
        ar
          ? "راجع ملفات المؤسسات وانشر الحقائق المعتمدة فقط."
          : "Review organization-authored profiles and publish only independently approved facts."
      }
      eyebrow={ar ? "حوكمة الحقائق" : "FACTUAL PROFILE GOVERNANCE"}
      summary={
        <>
          <p>
            {ar
              ? "مراجعة بشرية وفصل أدوار قبل النشر."
              : "Human review and separated duties before publication."}
          </p>
        </>
      }
      bodyClassName={styles.workspace}
    >
      <div className={styles.boundary}>
        <b>{ar ? "لا ادعاءات ضمنية" : "No implied claims"}</b>
        <span>
          {ar
            ? "النشر لا يعني إشغالاً مباشراً أو تقييماً للجودة السريرية أو تحققاً آلياً."
            : "Publication is not live occupancy, clinical-quality scoring, or automated verification."}
        </span>
      </div>
      {notice && (
        <div className={styles.success} role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          <button onClick={() => void load()}>
            {ar ? "إعادة المحاولة" : "Try again"}
          </button>
        </div>
      )}
      {!data ? (
        <div className={styles.loading}>
          {ar ? "جارٍ تحميل سجل الحوكمة…" : "Loading governance register…"}
        </div>
      ) : (
        <>
          <section className={styles.metrics}>
            {Object.entries(data.metrics).map(([k, v]) => (
              <article key={k}>
                <b>{v}</b>
                <span>{k.replaceAll(/([A-Z])/g, " $1")}</span>
              </article>
            ))}
          </section>
          <section className={styles.panel}>
            <h2>{ar ? "سجل الملفات" : "Profile register"}</h2>
            <div className={styles.governance}>
              {!data.items.length ? (
                <p>
                  {ar
                    ? "لا توجد ملفات في السجل."
                    : "No profiles in the register."}
                </p>
              ) : (
                data.items.map((item) => (
                  <article key={item.id}>
                    <header>
                      <div>
                        <small>
                          {item.organizationName} · {item.facilityName}
                        </small>
                        <h3>{ar ? item.nameAr : item.nameEn}</h3>
                      </div>
                      <span>{item.status}</span>
                    </header>
                    <div className={styles.bilingual}>
                      <p>{item.descriptionEn}</p>
                      <p dir="rtl">{item.descriptionAr}</p>
                    </div>
                    <div className={styles.meta}>
                      v{item.version} · {ar ? "فصل الأدوار" : "maker-checker"}:{" "}
                      {item.makerCheckerSatisfied ? "✓" : "—"} ·{" "}
                      {ar ? "تحديث المصدر" : "source updated"}:{" "}
                      {new Date(item.sourceUpdatedAt).toLocaleDateString()}
                    </div>
                    {["pending_review", "published"].includes(item.status) && (
                      <input
                        aria-label={ar ? "رمز السبب" : "Reason code"}
                        placeholder="facts_reviewed"
                        value={reasons[item.id] ?? ""}
                        onChange={(e) =>
                          setReasons({ ...reasons, [item.id]: e.target.value })
                        }
                      />
                    )}
                    <div className={styles.actions}>
                      {item.status === "pending_review" && (
                        <>
                          <button
                            disabled={busy || auditor}
                            onClick={() =>
                              void act(
                                {
                                  action: "review",
                                  decision: "approve",
                                  reasonCode:
                                    reasons[item.id] || "facts_reviewed",
                                  profileId: item.id,
                                  version: item.version,
                                },
                                ar
                                  ? "اعتمد المراجع الملف."
                                  : "Independent checker approved the profile.",
                              )
                            }
                          >
                            {ar ? "اعتماد" : "Approve"}
                          </button>
                          <button
                            className={styles.secondary}
                            disabled={busy || auditor || !reasons[item.id]}
                            onClick={() =>
                              void act(
                                {
                                  action: "review",
                                  decision: "return",
                                  reasonCode: reasons[item.id],
                                  profileId: item.id,
                                  version: item.version,
                                },
                                ar
                                  ? "أُعيد للتصحيح."
                                  : "Returned for correction.",
                              )
                            }
                          >
                            {ar ? "إعادة" : "Return"}
                          </button>
                        </>
                      )}
                      {item.status === "approved" && (
                        <button
                          disabled={busy || auditor}
                          onClick={() =>
                            void act(
                              {
                                action: "publish",
                                profileId: item.id,
                                version: item.version,
                              },
                              ar ? "نُشر الملف." : "Profile published.",
                            )
                          }
                        >
                          {ar ? "نشر يدوي" : "Publish manually"}
                        </button>
                      )}
                      {item.status === "published" && (
                        <button
                          className={styles.danger}
                          disabled={busy || auditor || !reasons[item.id]}
                          onClick={() =>
                            void act(
                              {
                                action: "retire",
                                reasonCode: reasons[item.id],
                                profileId: item.id,
                                version: item.version,
                              },
                              ar ? "أُوقف النشر." : "Profile retired.",
                            )
                          }
                        >
                          {ar ? "إيقاف النشر" : "Retire"}
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
          <section className={styles.panel}>
            <div className={styles.rehearsal}>
              <div>
                <h2>
                  {ar
                    ? "اختبار حوكمة اصطناعي"
                    : "Synthetic governance rehearsal"}
                </h2>
                <p>
                  {ar
                    ? "20 سيناريو بلا تغيير للملفات أو اتصال خارجي."
                    : "20 scenarios with no profile changes or external requests."}
                </p>
              </div>
              <button
                disabled={busy}
                onClick={() =>
                  void act(
                    { action: "run_rehearsal" },
                    ar ? "اكتمل الاختبار." : "Rehearsal completed.",
                  )
                }
              >
                {ar ? "تشغيل الاختبار" : "Run rehearsal"}
              </button>
            </div>
            {data.rehearsals.map((v) => (
              <small key={v.id}>
                {v.result} · {v.scenarioCount} ·{" "}
                {new Date(v.executedAt).toLocaleString()}
              </small>
            ))}
          </section>
        </>
      )}
    </AdminOperationsWorkspace>
  );
}
