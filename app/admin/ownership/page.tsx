"use client";
import AdminOperationsWorkspace from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { reyatiDate, reyatiNumber } from "@/lib/reyati-i18n";

type Control = { id: string; name: string; purpose: string };
type Operator = { userId: string; displayName: string; role: string };
type Assignment = {
  id: string;
  controlId: string;
  ownerUserId: string;
  ownerName: string;
  backupOwnerUserId: string | null;
  backupOwnerName: string | null;
  responseTargetMinutes: number;
  escalationPath: string;
  evidenceReference: string | null;
  evidenceStatus: string;
  lastRehearsedAt: string | null;
  version: number;
  updatedAt: string;
};
type OwnershipData = {
  role: string;
  controls: Control[];
  operators: Operator[];
  assignments: Assignment[];
};

async function api(init?: RequestInit) {
  const response = await fetch("/api/admin/ownership", {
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
      `/sign-in?redirect_url=${encodeURIComponent("/admin/ownership")}`,
    );
    throw new Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined) {
    const error = new Error(
      payload.message || payload.error || "Ownership workspace unavailable",
    );
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return payload.data;
}

const arabicControl: Record<string, { name: string; purpose: string }> = {
  incident_response: {
    name: "الاستجابة للحوادث",
    purpose: "ملكية إعلان الحادث والتنسيق والاحتواء والإغلاق.",
  },
  security_alerting: {
    name: "التنبيه الأمني",
    purpose: "استلام إشارات الأمن الآمنة للخصوصية وتقييمها وتصعيدها.",
  },
  backup_restore: {
    name: "النسخ الاحتياطي والاستعادة",
    purpose: "ملكية تجارب الاستعادة المستضافة وأدلة التعافي.",
  },
  care_continuity: {
    name: "استمرارية الرعاية",
    purpose: "ملكية الاستجابة للمواعيد المتأثرة وأهداف التواصل مع المرضى.",
  },
  data_lifecycle: {
    name: "دورة حياة البيانات السريرية",
    purpose: "ملكية الاحتفاظ والحجز القانوني والفحص واعتماد الحذف.",
  },
};

export default function PilotOwnershipCentre() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const [data, setData] = useState<OwnershipData | null>(null);
  const [selectedId, setSelectedId] = useState("incident_response");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function load() {
    const next = (await api()) as OwnershipData;
    setData(next);
  }
  useEffect(() => {
    let active = true;
    api()
      .then((value) => {
        if (active) setData(value as OwnershipData);
      })
      .catch((caught) => {
        if (active)
          setError(
            caught instanceof Error
              ? caught.message
              : "Ownership workspace unavailable",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const assignments = useMemo(
    () =>
      new Map((data?.assignments ?? []).map((item) => [item.controlId, item])),
    [data],
  );
  const selectedControl = data?.controls.find(
    (control) => control.id === selectedId,
  );
  const selected = assignments.get(selectedId);
  const verified =
    data?.assignments.filter((item) => item.evidenceStatus === "verified")
      .length ?? 0;
  const owned = data?.assignments.length ?? 0;
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedControl) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          controlId: selectedControl.id,
          version: selected?.version,
          ownerUserId: form.get("ownerUserId"),
          backupOwnerUserId: form.get("backupOwnerUserId"),
          responseTargetMinutes: Number(form.get("responseTargetMinutes")),
          escalationPath: form.get("escalationPath"),
          evidenceReference: form.get("evidenceReference"),
          evidenceStatus: form.get("evidenceStatus"),
          lastRehearsedAt: form.get("lastRehearsedAt"),
        }),
      });
      setNotice(
        ar
          ? "تم حفظ الملكية وإخطار المسؤولين وتسجيل التغيير."
          : "Ownership saved, accountable operators notified, and the change audited.",
      );
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Ownership could not be saved",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <AdminOperationsWorkspace
      arabic={ar}
      title={ar ? "مركز ملكية البرنامج التجريبي" : "Pilot Ownership Centre"}
      eyebrow={ar ? "الملكية والتصعيد" : "OWNERSHIP & ESCALATION"}
      summary={
        <><b>{ar ? "المساءلة قبل الإطلاق" : "Accountability before launch"}</b>
          <span>
            {ar
              ? "عيّن مسؤولين أساسيين واحتياطيين، وأهداف الاستجابة، ومسار التصعيد، وأدلة التدريب لكل ضابط حرج."
              : "Assign primary and backup owners, response targets, escalation paths, and rehearsal evidence for every critical control."}
          </span>
          <button onClick={() => void load()}>
            ↻ {ar ? "تحديث" : "Refresh"}
          </button>
          <p>
            {ar
              ? "لا تصبح الضوابط جاهزة بمجرد وجود الكود؛ يلزم مالك واستجابة ودليل."
              : "Controls do not become launch-ready because code exists; they need an owner, response path, and evidence."}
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
      bodyClassName="ownership-workspace"
    >
      <section className="ownership-summary">
        <article>
          <b>{reyatiNumber(owned, lang)}/5</b>
          <span>{ar ? "ضوابط لها مالك" : "controls owned"}</span>
        </article>
        <article>
          <b>{reyatiNumber(verified, lang)}/5</b>
          <span>{ar ? "أدلة موثقة" : "evidence verified"}</span>
        </article>
        <div>
          <b>
            {owned === 5
              ? ar
                ? "اكتملت تغطية الملكية"
                : "Ownership coverage complete"
              : ar
                ? "ما زالت الملكية غير مكتملة"
                : "Ownership coverage remains incomplete"}
          </b>
          <p>
            {ar
              ? "لا تتجاوز الملكية العوائق التقنية أو التنظيمية؛ لكنها تحدد من يتحمل مسؤولية إغلاقها."
              : "Ownership does not override technical or regulatory blockers; it establishes who is accountable for closing them."}
          </p>
        </div>
      </section>
      {loading && (
        <div className="ownership-state">
          {ar
            ? "جارٍ تحميل سجل الملكية المحمي…"
            : "Loading the protected ownership register…"}
        </div>
      )}
      {error && (
        <div className="ownership-alert error">
          <span>{error}</span>
          <button onClick={() => setError("")}>×</button>
        </div>
      )}
      {notice && (
        <div className="ownership-alert success">
          <span>✓ {notice}</span>
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}
      {data && (
        <section className="ownership-layout">
          <div className="ownership-controls">
            {data.controls.map((control) => {
              const assignment = assignments.get(control.id);
              const copy = ar ? arabicControl[control.id] : control;
              return (
                <button
                  key={control.id}
                  className={selectedId === control.id ? "active" : ""}
                  onClick={() => setSelectedId(control.id)}
                >
                  <span className={assignment?.evidenceStatus ?? "unassigned"}>
                    {assignment?.evidenceStatus === "verified"
                      ? "✓"
                      : assignment
                        ? "i"
                        : "—"}
                  </span>
                  <div>
                    <b>{copy.name}</b>
                    <p>{copy.purpose}</p>
                    {assignment && (
                      <small>
                        {assignment.ownerName} ·{" "}
                        {assignment.responseTargetMinutes}{" "}
                        {ar ? "دقيقة" : "min"}
                      </small>
                    )}
                  </div>
                  <i>
                    {assignment
                      ? assignment.evidenceStatus === "verified"
                        ? ar
                          ? "موثق"
                          : "VERIFIED"
                        : ar
                          ? "مسودة"
                          : "DRAFT"
                      : ar
                        ? "غير معين"
                        : "UNASSIGNED"}
                  </i>
                </button>
              );
            })}
          </div>
          {selectedControl && (
            <aside className="ownership-editor">
              <div>
                <p>{ar ? "ضابط البرنامج" : "PILOT CONTROL"}</p>
                <h2>
                  {ar
                    ? arabicControl[selectedControl.id].name
                    : selectedControl.name}
                </h2>
                <span>
                  {ar
                    ? arabicControl[selectedControl.id].purpose
                    : selectedControl.purpose}
                </span>
              </div>
              {data.role !== "platform_admin" ? (
                <section className="ownership-readonly">
                  <b>{ar ? "عرض تدقيق فقط" : "Audit-only view"}</b>
                  <p>
                    {ar
                      ? "يمكن لمدير المنصة فقط تغيير تعيينات الملكية."
                      : "Only a platform administrator can change ownership assignments."}
                  </p>
                  {selected && (
                    <dl>
                      <div>
                        <dt>{ar ? "المالك" : "Owner"}</dt>
                        <dd>{selected.ownerName}</dd>
                      </div>
                      <div>
                        <dt>{ar ? "البديل" : "Backup"}</dt>
                        <dd>
                          {selected.backupOwnerName ||
                            (ar ? "غير معين" : "Not assigned")}
                        </dd>
                      </div>
                      <div>
                        <dt>{ar ? "هدف الاستجابة" : "Response target"}</dt>
                        <dd>
                          {selected.responseTargetMinutes}{" "}
                          {ar ? "دقيقة" : "minutes"}
                        </dd>
                      </div>
                    </dl>
                  )}
                </section>
              ) : (
                <form
                  key={`${selectedId}:${selected?.version ?? 0}`}
                  onSubmit={save}
                >
                  <label>
                    {ar ? "المالك المسؤول" : "Accountable owner"}
                    <select
                      name="ownerUserId"
                      required
                      defaultValue={selected?.ownerUserId ?? ""}
                    >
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
                  <label>
                    {ar ? "المالك الاحتياطي" : "Backup owner"}
                    <select
                      name="backupOwnerUserId"
                      defaultValue={selected?.backupOwnerUserId ?? ""}
                    >
                      <option value="">{ar ? "لا يوجد" : "None"}</option>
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
                  <label>
                    {ar
                      ? "هدف الاستجابة بالدقائق"
                      : "Response target in minutes"}
                    <input
                      name="responseTargetMinutes"
                      type="number"
                      min={5}
                      max={1440}
                      required
                      defaultValue={selected?.responseTargetMinutes ?? 30}
                    />
                  </label>
                  <label>
                    {ar ? "مسار التصعيد" : "Escalation path"}
                    <textarea
                      name="escalationPath"
                      minLength={10}
                      maxLength={1000}
                      required
                      defaultValue={selected?.escalationPath ?? ""}
                      placeholder={
                        ar
                          ? "حدد نقطة البدء والبديل ووقت التصعيد…"
                          : "Define the first contact, fallback, and escalation timing…"
                      }
                    />
                  </label>
                  <div className="ownership-evidence">
                    <label>
                      {ar ? "حالة الدليل" : "Evidence status"}
                      <select
                        name="evidenceStatus"
                        defaultValue={selected?.evidenceStatus ?? "draft"}
                      >
                        <option value="draft">{ar ? "مسودة" : "Draft"}</option>
                        <option value="verified">
                          {ar ? "موثق" : "Verified"}
                        </option>
                        <option value="expired">
                          {ar ? "منتهي" : "Expired"}
                        </option>
                      </select>
                    </label>
                    <label>
                      {ar ? "آخر تدريب" : "Last rehearsed"}
                      <input
                        name="lastRehearsedAt"
                        type="date"
                        max={new Date().toISOString().slice(0, 10)}
                        defaultValue={
                          selected?.lastRehearsedAt
                            ? new Date(selected.lastRehearsedAt)
                                .toISOString()
                                .slice(0, 10)
                            : ""
                        }
                      />
                    </label>
                  </div>
                  <label>
                    {ar ? "مرجع الدليل" : "Evidence reference"}
                    <input
                      name="evidenceReference"
                      maxLength={240}
                      defaultValue={selected?.evidenceReference ?? ""}
                      placeholder={
                        ar
                          ? "مثال: رقم محضر التدريب المعتمد"
                          : "e.g. approved rehearsal record reference"
                      }
                    />
                  </label>
                  {selected?.updatedAt && (
                    <small>
                      {ar ? "آخر تحديث" : "Last updated"}:{" "}
                      {reyatiDate(selected.updatedAt, lang, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </small>
                  )}
                  <button type="submit" disabled={saving}>
                    {saving
                      ? ar
                        ? "جارٍ الحفظ…"
                        : "Saving…"
                      : ar
                        ? "حفظ الملكية"
                        : "Save ownership"}
                  </button>
                </form>
              )}
            </aside>
          )}
        </section>
      )}
    </AdminOperationsWorkspace>
  );
}
