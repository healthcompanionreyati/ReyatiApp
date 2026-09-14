"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/ReyatiLocaleProvider";
import { reyatiDate } from "@/lib/reyati-i18n";
import s from "@/app/care-operations.module.css";

type Worker = {
  id: string;
  organizationId: string;
  displayName: string;
  roleLabelEn: string;
  credentialStatus: string;
  approvedCategories: string[];
};
type Item = {
  id: string;
  organizationId: string;
  patientName: string;
  serviceNameEn: string;
  serviceCategory: string;
  status: string;
  version: number;
  addressLine: string;
  area: string;
  accessInstructions: string;
  accessibilityNeeds: string;
  intakeJson: string;
  requestedWindowStart: string;
  requestedWindowEnd: string;
  allowEnRouteStatus: boolean;
  assignedWorker?: {
    displayName: string;
    roleLabelEn: string;
    credentialType: string;
    credentialReference: string;
  } | null;
};
type Data = { requests: Item[]; workers: Worker[] };
async function api(init?: RequestInit) {
  const response = await fetch("/api/partner/home-care", {
      cache: "no-store",
      credentials: "same-origin",
      ...init,
    }),
    payload = (await response.json().catch(() => ({}))) as {
      data?: unknown;
      message?: string;
      error?: string;
    };
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/partner/home-care");
    throw Error("Authentication required");
  }
  if (!response.ok || payload.data === undefined)
    throw Error(
      payload.message || payload.error || "Home-care workspace unavailable",
    );
  return payload.data;
}
function safeIntake(value: string) {
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export default function PartnerHomeCarePage() {
  const { lang } = useReyatiLocale(),
    ar = lang === "ar",
    [data, setData] = useState<Data | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData((await api()) as Data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unavailable");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  async function act(
    item: Item,
    action: string,
    extra: Record<string, unknown> = {},
  ) {
    setBusy(true);
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          requestId: item.id,
          version: item.version,
          ...extra,
        }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update request");
    } finally {
      setBusy(false);
    }
  }
  function assign(event: FormEvent<HTMLFormElement>, item: Item) {
    event.preventDefault();
    const value = new FormData(event.currentTarget);
    void act(item, "assign", {
      workerId: value.get("workerId"),
      arrivalWindowStart: new Date(
        String(value.get("arrivalStart")),
      ).toISOString(),
      arrivalWindowEnd: new Date(String(value.get("arrivalEnd"))).toISOString(),
    });
  }
  function advance(event: FormEvent<HTMLFormElement>, item: Item) {
    event.preventDefault();
    const value = new FormData(event.currentTarget);
    void act(item, "advance", {
      nextStatus: value.get("nextStatus"),
      completionSummary: value.get("completionSummary"),
      completionEvidenceReference: value.get("evidenceReference"),
    });
  }
  return (
    <OperationsWorkspace
      role="partner"
      arabic={ar}
      title={
        ar
          ? "المهني المناسب. الزيارة المناسبة."
          : "The right professional. The right visit."
      }
      description={
        ar
          ? "راجع المتطلبات، ثم اقبل وعيّن مهنياً معتمداً وتتبع مراحل الخدمة بشكل مضبوط."
          : "Review the approved intake, accept the request, assign a credentialed professional, and declare each controlled service milestone."
      }
      eyebrow="CONTROLLED PARTNER WORKSPACE"
      summary={
        <>
          <p>
            Only approved services and credentialed professionals. No freelancer
            marketplace, live location tracking, or external status delivery.
          </p>
        </>
      }
      bodyClassName={s.work}
    >
      {error && <div className={s.alert}>{error}</div>}
      <section className={s.list}>
        {data?.requests.map((item) => {
          const workers = data.workers.filter(
            (worker) =>
              worker.organizationId === item.organizationId &&
              worker.approvedCategories.includes(item.serviceCategory),
          );
          const intake = safeIntake(item.intakeJson);
          const next =
            item.status === "assigned"
              ? item.allowEnRouteStatus
                ? ["en_route", "arrived", "cancelled"]
                : ["arrived", "cancelled"]
              : item.status === "en_route"
                ? ["arrived", "unable_to_complete"]
                : item.status === "arrived"
                  ? ["in_progress", "unable_to_complete"]
                  : item.status === "in_progress"
                    ? ["completed", "unable_to_complete"]
                    : [];
          return (
            <article className={s.request} key={item.id}>
              <header>
                <div>
                  <b>
                    {item.patientName} · {item.serviceNameEn}
                  </b>
                  <span>
                    {item.addressLine}, {item.area}
                  </span>
                </div>
                <i className={s.status}>{item.status.replaceAll("_", " ")}</i>
              </header>
              <div className={s.details}>
                <div>
                  <small>Requested window</small>
                  <b>
                    {reyatiDate(item.requestedWindowStart, lang, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    –{" "}
                    {reyatiDate(item.requestedWindowEnd, lang, {
                      timeStyle: "short",
                    })}
                  </b>
                </div>
                <div>
                  <small>Accessibility</small>
                  <b>{item.accessibilityNeeds || "None declared"}</b>
                </div>
                <div>
                  <small>Access</small>
                  <b>{item.accessInstructions || "No special instructions"}</b>
                </div>
                <div>
                  <small>Safe intake</small>
                  <b>
                    {[
                      intake.mobilitySupport && "mobility support",
                      intake.infectionPrecautions && "infection precautions",
                      intake.petsPresent && "pet present",
                    ]
                      .filter(Boolean)
                      .join(", ") || "No flags"}
                  </b>
                </div>
              </div>
              {item.assignedWorker && (
                <div className={s.worker}>
                  <b>{item.assignedWorker.displayName}</b>
                  <small>
                    {item.assignedWorker.roleLabelEn} ·{" "}
                    {item.assignedWorker.credentialType}{" "}
                    {item.assignedWorker.credentialReference}
                  </small>
                </div>
              )}
              {item.status === "requested" && (
                <div className={s.actions}>
                  <button
                    className={s.primary}
                    disabled={busy}
                    onClick={() => void act(item, "accept")}
                  >
                    Accept request
                  </button>
                  <button
                    className={s.danger}
                    disabled={busy}
                    onClick={() =>
                      void act(item, "reject", {
                        reasonCode: "capacity_unavailable",
                      })
                    }
                  >
                    Reject · capacity unavailable
                  </button>
                </div>
              )}
              {item.status === "accepted" && (
                <form
                  className={s.form}
                  onSubmit={(event) => assign(event, item)}
                >
                  <div className={s.row}>
                    <label>
                      Credentialed professional
                      <select name="workerId" required defaultValue="">
                        <option value="" disabled>
                          Choose approved professional
                        </option>
                        {workers.map((worker) => (
                          <option key={worker.id} value={worker.id}>
                            {worker.displayName} · {worker.roleLabelEn}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Arrival window starts
                      <input
                        name="arrivalStart"
                        type="datetime-local"
                        required
                      />
                    </label>
                  </div>
                  <label>
                    Arrival window ends
                    <input name="arrivalEnd" type="datetime-local" required />
                  </label>
                  <button
                    className={s.primary}
                    disabled={busy || !workers.length}
                  >
                    Assign professional & share limited identity
                  </button>
                </form>
              )}
              {next.length > 0 && (
                <form
                  className={s.form}
                  onSubmit={(event) => advance(event, item)}
                >
                  <label>
                    Next controlled status
                    <select name="nextStatus">
                      {next.map((status) => (
                        <option key={status} value={status}>
                          {status.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Completion or exception summary
                    <textarea name="completionSummary" maxLength={1000} />
                  </label>
                  <label>
                    Controlled evidence reference (optional)
                    <input name="evidenceReference" maxLength={200} />
                  </label>
                  <button className={s.primary} disabled={busy}>
                    Update status
                  </button>
                  <small>
                    Status is declared by the partner. It does not imply live
                    worker location tracking.
                  </small>
                </form>
              )}
            </article>
          );
        })}
        {data && !data.requests.length && (
          <div className={s.empty}>
            No home-care requests for your approved organizations.
          </div>
        )}
      </section>
    </OperationsWorkspace>
  );
}
