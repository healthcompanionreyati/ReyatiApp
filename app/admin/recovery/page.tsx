"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { reyatiDate, reyatiNumber } from "@/lib/reyati-i18n";

type Operator = { userId: string; displayName: string; role: string };
type Event = {
  id: string;
  action: string;
  note: string;
  actorName: string;
  createdAt: string;
};
type Rehearsal = {
  id: string;
  reference: string;
  scope: string;
  ownerUserId: string;
  ownerName: string;
  status: string;
  targetRtoMinutes: number;
  targetRpoMinutes: number;
  plannedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  measuredRtoMinutes: number | null;
  recoveryPointAgeMinutes: number | null;
  integrityStatus: string;
  evidenceReference: string | null;
  reviewStatus: string;
  reviewerName: string | null;
  reviewNote: string | null;
  withinTargets: boolean;
  version: number;
  events: Event[];
};
type Data = {
  role: string;
  currentUserId: string;
  operators: Operator[];
  scopes: string[];
  rehearsals: Rehearsal[];
};
const words: Record<string, { en: string; ar: string }> = {
  database: { en: "Database", ar: "قاعدة البيانات" },
  documents: { en: "Document storage", ar: "تخزين المستندات" },
  full_platform: { en: "Full platform", ar: "المنصة الكاملة" },
  planned: { en: "Planned", ar: "مخطط" },
  in_progress: { en: "In progress", ar: "قيد التنفيذ" },
  completed: { en: "Completed", ar: "مكتمل" },
  failed: { en: "Failed", ar: "فشل" },
  cancelled: { en: "Cancelled", ar: "ملغي" },
  pending: { en: "Pending review", ar: "بانتظار المراجعة" },
  verified: { en: "Verified", ar: "موثق" },
  rejected: { en: "Rejected", ar: "مرفوض" },
  passed: { en: "Passed", ar: "ناجح" },
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/recovery", {
    credentials: "same-origin",
    ...init,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    data?: unknown;
    message?: string;
    error?: string;
  };
  if (response.status === 401) {
    window.location.assign(
      `/sign-in?redirect_url=${encodeURIComponent("/admin/recovery")}`,
    );
    throw new Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined)
    throw new Error(
      payload.message || payload.error || "Recovery workspace unavailable",
    );
  return payload.data;
}

export default function RecoveryRehearsalCentre() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function load() {
    const next = (await api()) as Data;
    setData(next);
    setSelectedId((current) => current || next.rehearsals[0]?.id || "");
  }
  useEffect(() => {
    let active = true;
    api()
      .then((value) => {
        if (!active) return;
        const next = value as Data;
        setData(next);
        setSelectedId(next.rehearsals[0]?.id || "");
      })
      .catch((caught) => {
        if (active)
          setError(
            caught instanceof Error
              ? caught.message
              : "Recovery workspace unavailable",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const selected = useMemo(
    () => data?.rehearsals.find((item) => item.id === selectedId) ?? null,
    [data, selectedId],
  );
  const verified =
    data?.rehearsals.filter((item) => item.reviewStatus === "verified")
      .length ?? 0;
  const attention =
    data?.rehearsals.filter(
      (item) => item.status === "failed" || item.reviewStatus === "rejected",
    ).length ?? 0;
  const copy = (value: string) =>
    words[value]?.[ar ? "ar" : "en"] ?? value.replaceAll("_", " ");
  const availableActions = useMemo(() => {
    if (!selected || !data) return [];
    if (data.role === "platform_admin" && selected.status === "planned")
      return ["start", "cancel"];
    if (data.role === "platform_admin" && selected.status === "in_progress")
      return ["complete"];
    if (
      ["completed", "failed"].includes(selected.status) &&
      selected.reviewStatus === "pending" &&
      selected.ownerUserId !== data.currentUserId
    )
      return ["verify", "reject"];
    return [];
  }, [data, selected]);
  async function submit(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setNotice(
        ar
          ? "تم تسجيل دليل التدريب وإخطار المسؤولين وتحديث الجاهزية."
          : "Rehearsal evidence recorded, operators notified, and readiness recalculated.",
      );
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The change could not be saved",
      );
    } finally {
      setBusy(false);
    }
  }
  function plan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit({
      operation: "create",
      scope: form.get("scope"),
      ownerUserId: form.get("ownerUserId"),
      targetRtoMinutes: Number(form.get("targetRtoMinutes")),
      targetRpoMinutes: Number(form.get("targetRpoMinutes")),
      plannedAt: form.get("plannedAt"),
    });
  }
  function act(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    void submit({
      operation: "update",
      rehearsalId: selected.id,
      version: selected.version,
      action: form.get("action"),
      note: form.get("note"),
      measuredRtoMinutes: Number(form.get("measuredRtoMinutes")),
      recoveryPointAgeMinutes: Number(form.get("recoveryPointAgeMinutes")),
      integrityStatus: form.get("integrityStatus"),
      evidenceReference: form.get("evidenceReference"),
    });
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "مركز تجارب الاستعادة" : "Recovery Rehearsal Centre"}
      eyebrow={ar ? "النسخ الاحتياطي والاستعادة" : "BACKUP & RECOVERY"}
      summary={
        <><b>{ar ? "بيانات اصطناعية فقط" : "Synthetic data only"}</b>
          <span>
            {ar
              ? "خطط تجربة معزولة، قس زمن الاستعادة ونقطة الاستعادة، تحقق من السلامة، واطلب مراجعة مستقلة."
              : "Plan an isolated rehearsal, measure recovery time and recovery point, verify integrity, and require independent review."}
          </span>
          <button onClick={() => void load()}>
            ↻ {ar ? "تحديث" : "Refresh"}
          </button>
          <p>
            {ar
              ? "تُجرى التجارب في بيئة استعادة مستضافة ومعزولة. هذا السجل لا ينفذ استعادة تلقائية ولا يحتوي على بيانات مرضى."
              : "Rehearsals run in an isolated hosted recovery environment. This register does not trigger an automatic restore or contain patient data."}
          </p>
        </>
      }
      actions={
        <>
          <ActionLink href="/notifications" variant="quiet">
            ●
          </ActionLink>
        </>
      }
      bodyClassName="recovery-workspace"
    >
      <section className="recovery-summary">
        <article>
          <b>{reyatiNumber(verified, lang)}</b>
          <span>{ar ? "أدلة موثقة" : "verified rehearsals"}</span>
        </article>
        <article className={attention ? "attention" : ""}>
          <b>{reyatiNumber(attention, lang)}</b>
          <span>{ar ? "تحتاج معالجة" : "need attention"}</span>
        </article>
        <div>
          <b>
            {ar ? "المراجعة المستقلة مطلوبة" : "Independent review required"}
          </b>
          <p>
            {ar
              ? "لا يمكن لمالك التجربة توثيق دليله بنفسه. ولا تُرفع بوابة الجاهزية إلا لتجربة منصة كاملة حديثة ضمن هدفي RTO وRPO."
              : "The rehearsal owner cannot verify their own evidence. Readiness clears only for a recent full-platform rehearsal within both RTO and RPO targets."}
          </p>
        </div>
      </section>
      {loading && (
        <div className="recovery-state">
          {ar
            ? "جارٍ تحميل سجل الاستعادة المحمي…"
            : "Loading the protected recovery register…"}
        </div>
      )}
      {error && (
        <div className="recovery-alert error">
          <span>{error}</span>
          <button onClick={() => setError("")}>×</button>
        </div>
      )}
      {notice && (
        <div className="recovery-alert success">
          <span>✓ {notice}</span>
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}
      {data && (
        <section className="recovery-grid">
          <div>
            <form className="recovery-plan" onSubmit={plan}>
              <p>{ar ? "تجربة مستضافة معزولة" : "ISOLATED HOSTED REHEARSAL"}</p>
              <h2>{ar ? "خطط تجربة" : "Plan a rehearsal"}</h2>
              <div className="recovery-pair">
                <label>
                  {ar ? "النطاق" : "Scope"}
                  <select name="scope" required>
                    {data.scopes.map((scope) => (
                      <option key={scope} value={scope}>
                        {copy(scope)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {ar ? "المالك" : "Owner"}
                  <select name="ownerUserId" required>
                    {data.operators.map((operator) => (
                      <option
                        key={`${operator.userId}:${operator.role}`}
                        value={operator.userId}
                      >
                        {operator.displayName} ·{" "}
                        {operator.role.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="recovery-pair">
                <label>
                  {ar ? "هدف RTO بالدقائق" : "RTO target · minutes"}
                  <input
                    name="targetRtoMinutes"
                    type="number"
                    min={1}
                    max={10080}
                    defaultValue={60}
                    required
                  />
                </label>
                <label>
                  {ar ? "هدف RPO بالدقائق" : "RPO target · minutes"}
                  <input
                    name="targetRpoMinutes"
                    type="number"
                    min={1}
                    max={10080}
                    defaultValue={15}
                    required
                  />
                </label>
              </div>
              <label>
                {ar ? "التاريخ المخطط" : "Planned date"}
                <input name="plannedAt" type="datetime-local" required />
              </label>
              <small>
                {ar
                  ? "البيئة ثابتة: استعادة مستضافة معزولة، ببيانات اصطناعية فقط."
                  : "Environment is fixed: isolated hosted recovery, using synthetic data only."}
              </small>
              <button disabled={busy || data.role !== "platform_admin"}>
                {data.role !== "platform_admin"
                  ? ar
                    ? "عرض تدقيق فقط"
                    : "Audit-only view"
                  : busy
                    ? ar
                      ? "جارٍ الحفظ…"
                      : "Saving…"
                    : ar
                      ? "تخطيط التجربة"
                      : "Plan rehearsal"}
              </button>
            </form>
            <section className="recovery-list">
              <div>
                <h2>{ar ? "سجل التجارب" : "Rehearsal register"}</h2>
                <span>{reyatiNumber(data.rehearsals.length, lang)}</span>
              </div>
              {data.rehearsals.length === 0 ? (
                <p className="recovery-state">
                  {ar
                    ? "لا يوجد دليل استعادة بعد؛ تبقى بوابة الجاهزية مغلقة."
                    : "No recovery evidence exists yet; the readiness gate remains blocked."}
                </p>
              ) : (
                data.rehearsals.map((item) => (
                  <button
                    key={item.id}
                    className={selectedId === item.id ? "active" : ""}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span>↻</span>
                    <div>
                      <b>{copy(item.scope)}</b>
                      <small>
                        {item.reference} · {item.ownerName}
                      </small>
                    </div>
                    <i className={item.reviewStatus}>
                      {item.reviewStatus === "verified"
                        ? copy(item.reviewStatus)
                        : copy(item.status)}
                    </i>
                  </button>
                ))
              )}
            </section>
          </div>
          <aside className="recovery-detail">
            {selected ? (
              <>
                <div className="recovery-detail-head">
                  <span>↻</span>
                  <div>
                    <p>{selected.reference}</p>
                    <h2>{copy(selected.scope)}</h2>
                    <small>
                      {selected.ownerName} · {copy(selected.status)}
                    </small>
                  </div>
                  <i className={selected.reviewStatus}>
                    {copy(selected.reviewStatus)}
                  </i>
                </div>
                <section className="recovery-targets">
                  <article>
                    <span>RTO</span>
                    <b>
                      {selected.measuredRtoMinutes ?? "—"} /{" "}
                      {selected.targetRtoMinutes} min
                    </b>
                  </article>
                  <article>
                    <span>RPO</span>
                    <b>
                      {selected.recoveryPointAgeMinutes ?? "—"} /{" "}
                      {selected.targetRpoMinutes} min
                    </b>
                  </article>
                  <article>
                    <span>{ar ? "السلامة" : "Integrity"}</span>
                    <b>{copy(selected.integrityStatus)}</b>
                  </article>
                </section>
                <dl>
                  <div>
                    <dt>{ar ? "البيئة" : "Environment"}</dt>
                    <dd>
                      {ar
                        ? "استعادة مستضافة معزولة"
                        : "Isolated hosted recovery"}
                    </dd>
                  </div>
                  <div>
                    <dt>{ar ? "تصنيف البيانات" : "Data classification"}</dt>
                    <dd>{ar ? "اصطناعية فقط" : "Synthetic only"}</dd>
                  </div>
                  {selected.evidenceReference && (
                    <div>
                      <dt>{ar ? "مرجع الدليل" : "Evidence reference"}</dt>
                      <dd>{selected.evidenceReference}</dd>
                    </div>
                  )}
                  {selected.reviewerName && (
                    <div>
                      <dt>{ar ? "المراجع" : "Reviewer"}</dt>
                      <dd>{selected.reviewerName}</dd>
                    </div>
                  )}
                </dl>
                {availableActions.length ? (
                  <form
                    key={`${selected.id}:${selected.version}`}
                    onSubmit={act}
                  >
                    <label>
                      {ar ? "الإجراء" : "Action"}
                      <select name="action">
                        {availableActions.map((action) => (
                          <option key={action} value={action}>
                            {copy(action)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {selected.status === "in_progress" && (
                      <>
                        <div className="recovery-pair">
                          <label>
                            {ar ? "RTO المقاس" : "Measured RTO"}
                            <input
                              name="measuredRtoMinutes"
                              type="number"
                              min={1}
                              max={10080}
                            />
                          </label>
                          <label>
                            {ar ? "عمر نقطة الاستعادة" : "Recovery point age"}
                            <input
                              name="recoveryPointAgeMinutes"
                              type="number"
                              min={0}
                              max={10080}
                            />
                          </label>
                        </div>
                        <label>
                          {ar ? "فحص السلامة" : "Integrity check"}
                          <select name="integrityStatus">
                            <option value="passed">
                              {ar ? "ناجح" : "Passed"}
                            </option>
                            <option value="failed">
                              {ar ? "فشل" : "Failed"}
                            </option>
                          </select>
                        </label>
                        <label>
                          {ar ? "مرجع الدليل" : "Evidence reference"}
                          <input
                            name="evidenceReference"
                            minLength={6}
                            maxLength={240}
                          />
                        </label>
                      </>
                    )}
                    <label>
                      {ar ? "ملاحظة منقحة" : "Redacted evidence note"}
                      <textarea
                        name="note"
                        minLength={10}
                        maxLength={1200}
                        required
                        placeholder={
                          ar
                            ? "سجل الإجراء والنتيجة دون بيانات أو مفاتيح حساسة…"
                            : "Record action and outcome without sensitive data or keys…"
                        }
                      />
                    </label>
                    <button disabled={busy}>
                      {busy
                        ? ar
                          ? "جارٍ التسجيل…"
                          : "Recording…"
                        : ar
                          ? "تسجيل التحديث"
                          : "Record update"}
                    </button>
                  </form>
                ) : (
                  <div className="recovery-state">
                    {selected.reviewStatus === "pending" &&
                    ["completed", "failed"].includes(selected.status) &&
                    selected.ownerUserId === data.currentUserId
                      ? ar
                        ? "بانتظار مراجع مستقل؛ لا يمكن للمالك توثيق دليله بنفسه."
                        : "Awaiting an independent reviewer; owners cannot verify their own evidence."
                      : ar
                        ? "لا يوجد إجراء متاح لهذا الدور أو الحالة."
                        : "No action is available for this role or state."}
                  </div>
                )}
                <section className="recovery-timeline">
                  <h3>
                    {ar
                      ? "سجل أدلة غير قابل للتغيير"
                      : "Immutable evidence trail"}
                  </h3>
                  {selected.events.map((event) => (
                    <article key={event.id}>
                      <span>•</span>
                      <div>
                        <b>{event.action.replaceAll("_", " ")}</b>
                        <p>{event.note}</p>
                        <small>
                          {event.actorName} ·{" "}
                          {reyatiDate(event.createdAt, lang, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </small>
                      </div>
                    </article>
                  ))}
                </section>
              </>
            ) : (
              <div className="recovery-state">
                {ar
                  ? "اختر تجربة لمراجعتها."
                  : "Select a rehearsal to review it."}
              </div>
            )}
          </aside>
        </section>
      )}
    </AdminOperationsWorkspace>
  );
}
