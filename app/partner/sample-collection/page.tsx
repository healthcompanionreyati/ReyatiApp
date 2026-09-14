"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";

import { FormEvent, useCallback, useEffect, useState } from "react";
import styles from "@/app/care-operations.module.css";

type Collector = { id: string; displayName: string; roleLabel: string };
type Request = {
  id: string;
  patientName: string;
  tests: string[];
  status: string;
  version: number;
  addressLine: string;
  area: string;
  accessInstructions: string;
  accessibilityNeeds: string;
  requestedWindowStart: string;
  requestedWindowEnd: string;
  arrivalWindowStart: string | null;
  arrivalWindowEnd: string | null;
  collectorName: string | null;
  collectorRole: string | null;
};
type Data = {
  partner: { organizationName: string };
  collectors: Collector[];
  requests: Request[];
  boundaries: Record<string, boolean>;
  minimumNecessary: boolean;
};
async function api(init?: RequestInit) {
  const response = await fetch("/api/partner/sample-collection", {
    cache: "no-store",
    ...init,
  });
  const payload = await response.json();
  if (response.status === 401) {
    location.assign("/sign-in?redirect_url=/partner/sample-collection");
    throw new Error("Sign in required");
  }
  if (!response.ok)
    throw new Error(
      payload.message || payload.error || "Collection workspace unavailable",
    );
  return payload.data;
}
export default function PartnerSampleCollection() {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(() => api().then(setData), []);
  useEffect(() => {
    void load().catch((e) => setError(e.message));
  }, [load]);
  async function act(
    item: Request,
    action: string,
    extra: Record<string, unknown> = {},
  ) {
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: item.id,
          version: item.version,
          action,
          ...extra,
        }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update collection");
    } finally {
      setBusy(false);
    }
  }
  async function authorize(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "authorize_collector",
          subjectUserId: values.get("userId"),
          roleLabel: values.get("role"),
          credentialReference: values.get("credential"),
        }),
      });
      e.currentTarget.reset();
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to authorize collector",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <OperationsWorkspace
      role="partner"
      title="Assign verified people, not anonymous couriers."
      description={[
        data?.partner.organizationName || "Authorized partner",
        " receives minimum-necessary collection details and controls every visit transition.",
      ].join("")}
      eyebrow="APPROVED COLLECTION ORGANIZATION"
    >
      <section className={styles.body}>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.layout}>
          <article className={styles.panel}>
            <h2>Authorize a collector</h2>
            <p className={styles.boundary}>
              Organization owners and administrators can authorize an active
              practitioner member after credential verification.
            </p>
            <form className={styles.form} onSubmit={authorize}>
              <label>
                Member user ID
                <input name="userId" required maxLength={128} />
              </label>
              <label>
                Role shown to patient
                <input
                  name="role"
                  required
                  maxLength={80}
                  placeholder="Mobile phlebotomist"
                />
              </label>
              <label>
                Credential reference
                <input name="credential" required maxLength={120} />
              </label>
              <button className={styles.primary} disabled={busy}>
                Verify and authorize
              </button>
            </form>
            <h3>Available collectors</h3>
            {data?.collectors.map((c) => (
              <p className={styles.collector} key={c.id}>
                <b>{c.displayName}</b>
                <br />
                <small>{c.roleLabel} · verified and active</small>
              </p>
            ))}
          </article>
          <section className={styles.list}>
            {data?.requests.map((item) => (
              <article className={styles.card} key={item.id}>
                <header>
                  <div>
                    <h3>{item.tests.join(", ")}</h3>
                    <span className={styles.meta}>{item.patientName}</span>
                  </div>
                  <em className={styles.status}>
                    {item.status.replaceAll("_", " ")}
                  </em>
                </header>
                <div className={styles.details}>
                  <div>
                    <small>Collection address</small>
                    {item.addressLine}, {item.area}
                  </div>
                  <div>
                    <small>Preferred window</small>
                    {new Date(
                      item.requestedWindowStart,
                    ).toLocaleString()} –{" "}
                    {new Date(item.requestedWindowEnd).toLocaleTimeString()}
                  </div>
                  <div>
                    <small>Access</small>
                    {item.accessInstructions || "No special instructions"}
                  </div>
                  <div>
                    <small>Accessibility</small>
                    {item.accessibilityNeeds || "None declared"}
                  </div>
                </div>
                {item.collectorName && (
                  <p className={styles.collector}>
                    <b>{item.collectorName}</b>
                    <br />
                    <small>{item.collectorRole}</small>
                  </p>
                )}
                {item.status === "safety_hold" && (
                  <p className={styles.hold}>
                    Controlled safety hold active. Do not continue collection.
                  </p>
                )}
                <div className={styles.actions}>
                  {item.status === "requested" && (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => void act(item, "accept")}
                    >
                      Accept request
                    </button>
                  )}
                  {item.status === "accepted" && (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() =>
                        void act(item, "schedule", {
                          arrivalWindowStart: new Date(
                            Date.now() + 86400000,
                          ).toISOString(),
                          arrivalWindowEnd: new Date(
                            Date.now() + 90000000,
                          ).toISOString(),
                        })
                      }
                    >
                      Schedule tomorrow
                    </button>
                  )}
                  {item.status === "scheduled" &&
                    data?.collectors.map((c) => (
                      <button
                        className={styles.primary}
                        key={c.id}
                        disabled={busy}
                        onClick={() =>
                          void act(item, "assign", { collectorId: c.id })
                        }
                      >
                        Assign {c.displayName}
                      </button>
                    ))}
                  {item.status === "assigned" && (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => void act(item, "arrive")}
                    >
                      Collector arrived
                    </button>
                  )}
                  {item.status === "arrived" && (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => void act(item, "collect")}
                    >
                      Sample collected
                    </button>
                  )}
                  {["assigned", "arrived"].includes(item.status) && (
                    <button
                      className={styles.quiet}
                      disabled={busy}
                      onClick={() =>
                        void act(item, "unable", {
                          reasonCode: "collection_not_possible",
                        })
                      }
                    >
                      Unable to collect
                    </button>
                  )}
                  {["accepted", "scheduled", "assigned", "arrived"].includes(
                    item.status,
                  ) && (
                    <>
                      <button
                        className={styles.quiet}
                        disabled={busy}
                        onClick={() =>
                          void act(item, "safety_hold", {
                            reasonCode: "identity_mismatch",
                          })
                        }
                      >
                        Identity mismatch
                      </button>
                      <button
                        className={styles.danger}
                        disabled={busy}
                        onClick={() =>
                          void act(item, "safety_hold", {
                            reasonCode: "safety_concern",
                          })
                        }
                      >
                        Safety hold
                      </button>
                    </>
                  )}
                  {["requested", "accepted", "scheduled", "assigned"].includes(
                    item.status,
                  ) && (
                    <button
                      className={styles.danger}
                      disabled={busy}
                      onClick={() => void act(item, "cancel")}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            ))}
            {data && !data.requests.length && (
              <div className={styles.empty}>
                No assigned collection requests.
              </div>
            )}
          </section>
        </div>
      </section>
    </OperationsWorkspace>
  );
}
