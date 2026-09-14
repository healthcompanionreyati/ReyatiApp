"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { reyatiDate, reyatiNumber } from "@/lib/reyati-i18n";

type Operator = { userId: string; displayName: string; role: string };
type HoldEvent = {
  id: string;
  action: string;
  note: string;
  actorName: string;
  createdAt: string;
};
type Hold = {
  id: string;
  reference: string;
  recordClass: string;
  scopeType: string;
  protectedReference: string;
  reasonCode: string;
  authorityReference: string;
  ownerUserId: string;
  ownerName: string;
  placedByUserId: string;
  placedByName: string;
  releaseRequestedByUserId: string | null;
  releaseReviewerName: string | null;
  status: string;
  placedAt: string;
  reviewDueAt: string;
  reviewOverdue: boolean;
  version: number;
  events: HoldEvent[];
};
type Data = {
  role: string;
  currentUserId: string;
  recordClasses: string[];
  scopes: string[];
  reasons: string[];
  operators: Operator[];
  holds: Hold[];
};
const labels: Record<string, { en: string; ar: string }> = {
  finalized_encounters: { en: "Finalized encounters", ar: "اللقاءات النهائية" },
  medical_documents: { en: "Medical documents", ar: "المستندات الطبية" },
  appointment_records: { en: "Appointment records", ar: "سجلات المواعيد" },
  audit_security_events: {
    en: "Audit & security events",
    ar: "أحداث التدقيق والأمن",
  },
  communications_metadata: {
    en: "Communications metadata",
    ar: "بيانات الاتصالات الوصفية",
  },
  record: { en: "Single record", ar: "سجل واحد" },
  account: { en: "Account scope", ar: "نطاق حساب" },
  organization: { en: "Organization scope", ar: "نطاق مؤسسة" },
  record_class: { en: "Entire record class", ar: "فئة السجل كاملة" },
  litigation: { en: "Litigation", ar: "نزاع قضائي" },
  regulatory_request: { en: "Regulatory request", ar: "طلب تنظيمي" },
  privacy_request: { en: "Privacy request", ar: "طلب خصوصية" },
  security_incident: { en: "Security incident", ar: "حادث أمني" },
  clinical_safety_review: {
    en: "Clinical safety review",
    ar: "مراجعة سلامة سريرية",
  },
  formal_investigation: { en: "Formal investigation", ar: "تحقيق رسمي" },
  active: { en: "Active", ar: "نشط" },
  release_pending: { en: "Release pending", ar: "إطلاق قيد المراجعة" },
  released: { en: "Released", ar: "مُفرج عنه" },
};
async function request(init?: RequestInit) {
  const response = await fetch("/api/admin/legal-holds", {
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
      `/sign-in?redirect_url=${encodeURIComponent("/admin/legal-holds")}`,
    );
    throw new Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined)
    throw new Error(
      payload.message || payload.error || "Legal hold workspace unavailable",
    );
  return payload.data;
}

export default function LegalHoldCentre() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<Data | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [scope, setScope] = useState("record");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function load() {
    const next = (await request()) as Data;
    setData(next);
    setSelectedId((current) => current || next.holds[0]?.id || "");
  }
  useEffect(() => {
    let active = true;
    request()
      .then((value) => {
        if (!active) return;
        const next = value as Data;
        setData(next);
        setSelectedId(next.holds[0]?.id || "");
      })
      .catch((caught) => {
        if (active)
          setError(
            caught instanceof Error
              ? caught.message
              : "Legal hold workspace unavailable",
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
    () => data?.holds.find((hold) => hold.id === selectedId) ?? null,
    [data, selectedId],
  );
  const activeCount =
    data?.holds.filter((hold) => hold.status !== "released").length ?? 0;
  const pendingCount =
    data?.holds.filter((hold) => hold.status === "release_pending").length ?? 0;
  const overdueCount =
    data?.holds.filter((hold) => hold.reviewOverdue).length ?? 0;
  const copy = (value: string) =>
    labels[value]?.[ar ? "ar" : "en"] ?? value.replaceAll("_", " ");
  async function submit(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setNotice(
        ar
          ? "تم حفظ القرار وتحديث سجل الأدلة."
          : "Decision saved and the evidence trail was updated.",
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
  function place(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit({
      operation: "place",
      recordClass: form.get("recordClass"),
      scopeType: form.get("scopeType"),
      protectedReference:
        scope === "record_class" ? "*" : form.get("protectedReference"),
      reasonCode: form.get("reasonCode"),
      authorityReference: form.get("authorityReference"),
      ownerUserId: form.get("ownerUserId"),
      reviewDays: Number(form.get("reviewDays")),
    });
  }
  function transition(action: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    void submit({
      operation: "transition",
      holdId: selected.id,
      version: selected.version,
      action,
      note: form.get("note"),
      reviewDays: Number(form.get("reviewDays")) || undefined,
    });
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "مركز عمليات الحجز القانوني" : "Legal Hold Operations Centre"}
      eyebrow={ar ? "الحماية من التصرف" : "DISPOSITION PROTECTION"}
      summary={
        <><b>{ar?"الحذف الآلي معطّل":"Automated deletion is disabled"}</b>
          <span>
            {ar
              ? "ضع حجزاً فورياً، وعيّن المالك، وراجع المواعيد، وافصل طلب الإفراج عن الموافقة المستقلة."
              : "Place an immediate hold, assign ownership, review due dates, and separate release requests from independent approval."}
          </span>
          <button onClick={() => void load()}>
            ↻ {ar ? "تحديث" : "Refresh"}
          </button>
          <p>
            {ar
              ? "الحجز يمنع التصرف في النطاق المعلن. يتطلب الإفراج مراجعة مستقلة ولا يفعّل الحذف."
              : "A hold blocks disposition for its declared scope. Release requires independent review and never activates deletion."}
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
      bodyClassName="hold-workspace"
    >
      <section className="hold-metrics">
        <article>
          <b>{reyatiNumber(activeCount, lang)}</b>
          <span>{ar ? "حجوزات مفتوحة" : "open holds"}</span>
        </article>
        <article>
          <b>{reyatiNumber(pendingCount, lang)}</b>
          <span>{ar ? "إفراجات قيد المراجعة" : "release reviews"}</span>
        </article>
        <article className={overdueCount ? "attention" : ""}>
          <b>{reyatiNumber(overdueCount, lang)}</b>
          <span>{ar ? "مراجعات متأخرة" : "overdue reviews"}</span>
        </article>
        <div>
          <b>{ar ? "حدود قرار واضحة" : "Clear decision boundary"}</b>
          <p>
            {ar
              ? "هذا السجل ينسق قرارات الحجز ولا يقدم مشورة قانونية أو يثبت الامتثال."
              : "This register coordinates hold decisions; it is not legal advice and does not establish compliance."}
          </p>
        </div>
      </section>
      {loading && (
        <div className="hold-state">
          {ar
            ? "جارٍ تحميل سجل الحجز المحمي…"
            : "Loading the protected hold register…"}
        </div>
      )}
      {error && (
        <div className="hold-alert error">
          <span>{error}</span>
          <button onClick={() => setError("")}>×</button>
        </div>
      )}
      {notice && (
        <div className="hold-alert success">
          <span>✓ {notice}</span>
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}
      {data && (
        <section className="hold-grid">
          <div>
            <form className="hold-form" onSubmit={place}>
              <p>{ar ? "أمر جديد" : "NEW ORDER"}</p>
              <h2>{ar ? "وضع حجز قانوني" : "Place legal hold"}</h2>
              <div className="hold-pair">
                <label>
                  {ar ? "فئة السجل" : "Record class"}
                  <select name="recordClass">
                    {data.recordClasses.map((item) => (
                      <option key={item} value={item}>
                        {copy(item)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {ar ? "النطاق" : "Scope"}
                  <select
                    name="scopeType"
                    value={scope}
                    onChange={(event) => setScope(event.target.value)}
                  >
                    {data.scopes.map((item) => (
                      <option key={item} value={item}>
                        {copy(item)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {scope !== "record_class" && (
                <label>
                  {ar ? "مرجع داخلي محمي" : "Protected internal reference"}
                  <input
                    name="protectedReference"
                    minLength={1}
                    maxLength={128}
                    pattern="[A-Za-z0-9:_.*-]+"
                    required
                    placeholder="record-id-or-opaque-reference"
                  />
                </label>
              )}
              <div className="hold-pair">
                <label>
                  {ar ? "رمز السبب" : "Reason code"}
                  <select name="reasonCode">
                    {data.reasons.map((item) => (
                      <option key={item} value={item}>
                        {copy(item)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {ar ? "المراجعة خلال أيام" : "Review in days"}
                  <input
                    name="reviewDays"
                    type="number"
                    min={1}
                    max={365}
                    defaultValue={30}
                    required
                  />
                </label>
              </div>
              <label>
                {ar ? "مرجع السلطة أو القضية" : "Authority or matter reference"}
                <input
                  name="authorityReference"
                  minLength={6}
                  maxLength={240}
                  required
                />
              </label>
              <label>
                {ar ? "المالك المسؤول" : "Accountable owner"}
                <select name="ownerUserId" required defaultValue="">
                  <option value="" disabled>
                    {ar ? "اختر مالكاً" : "Select an owner"}
                  </option>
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
              <button disabled={busy}>
                {busy
                  ? ar
                    ? "جارٍ الوضع…"
                    : "Placing…"
                  : ar
                    ? "وضع الحجز الآن"
                    : "Place hold now"}
              </button>
            </form>
            <section className="hold-list">
              <div>
                <h2>{ar ? "سجل الحجوزات" : "Hold register"}</h2>
                <span>{reyatiNumber(data.holds.length, lang)}</span>
              </div>
              {data.holds.length === 0 ? (
                <p className="hold-empty">
                  {ar
                    ? "لم يتم تسجيل أي حجز بعد."
                    : "No legal holds have been recorded."}
                </p>
              ) : (
                data.holds.map((hold) => (
                  <button
                    key={hold.id}
                    className={selectedId === hold.id ? "active" : ""}
                    onClick={() => setSelectedId(hold.id)}
                  >
                    <span>§</span>
                    <div>
                      <b>{hold.reference}</b>
                      <small>
                        {copy(hold.recordClass)} · {copy(hold.scopeType)}
                      </small>
                      <i>{hold.ownerName}</i>
                    </div>
                    <em
                      className={hold.reviewOverdue ? "overdue" : hold.status}
                    >
                      {hold.reviewOverdue
                        ? ar
                          ? "متأخر"
                          : "OVERDUE"
                        : copy(hold.status)}
                    </em>
                  </button>
                ))
              )}
            </section>
          </div>
          <aside className="hold-detail">
            {selected ? (
              <>
                <div className="hold-detail-head">
                  <span>§</span>
                  <div>
                    <p>{selected.reference}</p>
                    <h2>{copy(selected.recordClass)}</h2>
                    <small>
                      {copy(selected.scopeType)} · {selected.protectedReference}
                    </small>
                  </div>
                  <i className={selected.status}>{copy(selected.status)}</i>
                </div>
                <dl>
                  <div>
                    <dt>{ar ? "السبب" : "Reason"}</dt>
                    <dd>{copy(selected.reasonCode)}</dd>
                  </div>
                  <div>
                    <dt>{ar ? "المالك" : "Owner"}</dt>
                    <dd>{selected.ownerName}</dd>
                  </div>
                  <div>
                    <dt>{ar ? "وضعه" : "Placed by"}</dt>
                    <dd>{selected.placedByName}</dd>
                  </div>
                  <div>
                    <dt>{ar ? "المراجعة مستحقة" : "Review due"}</dt>
                    <dd>
                      {reyatiDate(selected.reviewDueAt, lang, {
                        dateStyle: "medium",
                      })}
                    </dd>
                  </div>
                  <div className="wide">
                    <dt>{ar ? "مرجع السلطة" : "Authority reference"}</dt>
                    <dd>{selected.authorityReference}</dd>
                  </div>
                </dl>
                {selected.status === "active" && (
                  <div className="hold-actions">
                    <Action
                      ar={ar}
                      busy={busy}
                      label={ar ? "طلب الإفراج" : "Request release"}
                      onSubmit={(event) => transition("request_release", event)}
                    />
                    <form onSubmit={(event) => transition("review", event)}>
                      <label>
                        {ar
                          ? "المراجعة التالية بالأيام"
                          : "Next review in days"}
                        <input
                          name="reviewDays"
                          type="number"
                          min={1}
                          max={365}
                          defaultValue={30}
                          required
                        />
                      </label>
                      <label>
                        {ar ? "ملاحظة المراجعة" : "Review note"}
                        <textarea
                          name="note"
                          minLength={10}
                          maxLength={1200}
                          required
                        />
                      </label>
                      <button disabled={busy}>
                        {ar ? "تسجيل المراجعة" : "Record review"}
                      </button>
                    </form>
                  </div>
                )}
                {selected.status === "release_pending" && (
                  <div className="hold-actions review">
                    <Action
                      ar={ar}
                      busy={busy}
                      label={ar ? "اعتماد الإفراج" : "Approve release"}
                      onSubmit={(event) => transition("approve_release", event)}
                    />
                    <Action
                      ar={ar}
                      busy={busy}
                      danger
                      label={ar ? "رفض الإفراج" : "Reject release"}
                      onSubmit={(event) => transition("reject_release", event)}
                    />
                    <p>
                      {ar
                        ? "لا يمكن للمالك أو واضع الحجز أو طالب الإفراج اعتماد الإفراج."
                        : "The owner, hold placer, and release requester cannot approve release."}
                    </p>
                  </div>
                )}
                <section className="hold-timeline">
                  <h3>
                    {ar
                      ? "سجل أدلة غير قابل للتغيير"
                      : "Immutable evidence trail"}
                  </h3>
                  {selected.events.map((item) => (
                    <article key={item.id}>
                      <span>•</span>
                      <div>
                        <b>{copy(item.action)}</b>
                        <p>{item.note}</p>
                        <small>
                          {item.actorName} ·{" "}
                          {reyatiDate(item.createdAt, lang, {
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
              <div className="hold-empty">
                {ar ? "اختر حجزاً لمراجعته." : "Select a hold to review it."}
              </div>
            )}
          </aside>
        </section>
      )}
    </AdminOperationsWorkspace>
  );
}
function Action({
  ar,
  busy,
  label,
  danger,
  onSubmit,
}: {
  ar: boolean;
  busy: boolean;
  label: string;
  danger?: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit}>
      <label>
        {ar ? "ملاحظة القرار" : "Decision note"}
        <textarea name="note" minLength={10} maxLength={1200} required />
      </label>
      <button className={danger ? "danger" : ""} disabled={busy}>
        {label}
      </button>
    </form>
  );
}
