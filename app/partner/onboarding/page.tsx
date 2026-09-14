"use client";
import { OperationsWorkspace } from "@/app/components/AdminOperationsWorkspace";
import { ActionLink } from "@/app/ui/Workspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import styles from "../../provider/team-access/provider-operations.module.css";
type Profile = {
  id: string;
  partnerType: string;
  registrationReference: string;
  licenceReference: string;
  licenceExpiresAt: string;
  serviceAreasJson: string;
  fulfilmentModesJson: string;
  evidenceReferencesJson: string;
  status: string;
  version: number;
};
type Data = {
  organization: {
    organizationName: string;
    organizationType: string;
    role: string;
  };
  profiles: Profile[];
  scopes: Array<{
    profileId: string;
    subjectReference: string;
    partnerRole: string;
    locationScopesJson: string;
    mfaEvidenceStatus: string;
    status: string;
  }>;
  partnerTypes: string[];
  partnerRoles: string[];
};
const init = {
    partnerType: "pharmacy",
    registrationReference: "",
    licenceReference: "",
    licenceExpiresAt: "",
    serviceAreas: "Doha",
    operatingHours: "Sun-Thu 08:00-18:00",
    fulfilmentModes: "pickup",
    evidenceReferences: "evidence_ref_demo",
    subjectReference: "",
    partnerRole: "operations",
    locationScopes: "",
  },
  label = (v: string) => v.replaceAll("_", " "),
  split = (v: string) =>
    v
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
export default function PartnerOnboarding() {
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
      const r = await fetch("/api/partner/onboarding", { cache: "no-store" }),
        p = (await r.json()) as { data?: Data; message?: string };
      if (!r.ok || !p.data)
        throw new Error(p.message ?? "Unable to load onboarding.");
      setData(p.data);
      setDraft((v) => ({
        ...v,
        partnerType: p.data?.organization.organizationType || v.partnerType,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load onboarding.");
    }
  }, []);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const post = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/partner/onboarding", {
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
    await post(
      {
        action: "create",
        partnerType: draft.partnerType,
        registrationReference: draft.registrationReference,
        licenceReference: draft.licenceReference,
        licenceExpiresAt: new Date(draft.licenceExpiresAt).toISOString(),
        serviceAreas: split(draft.serviceAreas),
        operatingHours: split(draft.operatingHours),
        fulfilmentModes: split(draft.fulfilmentModes),
        evidenceReferences: split(draft.evidenceReferences),
        accessScopes: draft.subjectReference
          ? [
              {
                subjectReference: draft.subjectReference,
                partnerRole: draft.partnerRole,
                locationScopes: split(draft.locationScopes),
              },
            ]
          : [],
      },
      "Private onboarding profile saved.",
    );
  };
  return (
    <OperationsWorkspace
      role="partner"
      arabic={ar}
      title={ar ? "إعداد الشريك والوصول" : "Partner onboarding & access"}
      description={
        ar
          ? "ملف مؤسسة مضبوط مع تراخيص ومناطق خدمة وأوضاع تنفيذ وأدلة ونطاقات وصول محددة."
          : "A controlled organization profile with licences, service areas, fulfilment modes, evidence references, and least-privilege access scopes."
      }
      eyebrow="verified operating boundary"
      actions={
        <>
          <ActionLink href="/partner/settlements" variant="quiet">
            Settlements
          </ActionLink>
        </>
      }
    >
      <div className={styles.content}>
        <section className={styles.boundary}>
          <b>{ar ? "الموافقة ليست تفعيلًا" : "Approval is not activation"}</b>
          <p>
            {ar
              ? "لا تحقق خارجي ولا منح أدوار أو تفعيل مؤسسة تلقائي ولا وصول لبيانات سريرية."
              : "No external verification, runtime role grants, automatic organization activation, or clinical-data access."}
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
                  <span className={styles.eyebrow}>maker workspace</span>
                  <h2>{ar ? "إنشاء ملف تشغيل" : "Create operating profile"}</h2>
                </div>
                <span className={styles.role}>{data.organization.role}</span>
              </div>
              <form className={styles.form} onSubmit={create}>
                <label>
                  Partner type
                  <select
                    value={draft.partnerType}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, partnerType: e.target.value }))
                    }
                  >
                    {data.partnerTypes.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Registration reference
                  <input
                    required
                    minLength={4}
                    value={draft.registrationReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        registrationReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Licence reference
                  <input
                    required
                    minLength={4}
                    value={draft.licenceReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        licenceReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Licence expiry
                  <input
                    required
                    type="date"
                    value={draft.licenceExpiresAt}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        licenceExpiresAt: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Service areas
                  <input
                    required
                    value={draft.serviceAreas}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, serviceAreas: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Operating hours
                  <input
                    required
                    value={draft.operatingHours}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        operatingHours: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Fulfilment modes
                  <input
                    required
                    value={draft.fulfilmentModes}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        fulfilmentModes: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Evidence references
                  <input
                    required
                    value={draft.evidenceReferences}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        evidenceReferences: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Optional staff reference
                  <input
                    pattern="[^@+\s]+"
                    value={draft.subjectReference}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        subjectReference: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Proposed partner role
                  <select
                    value={draft.partnerRole}
                    onChange={(e) =>
                      setDraft((v) => ({ ...v, partnerRole: e.target.value }))
                    }
                  >
                    {data.partnerRoles.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Location scopes
                  <input
                    value={draft.locationScopes}
                    onChange={(e) =>
                      setDraft((v) => ({
                        ...v,
                        locationScopes: e.target.value,
                      }))
                    }
                  />
                </label>
                <button className={styles.primary} disabled={busy}>
                  Save private draft
                </button>
              </form>
            </section>
            <section className={styles.panel}>
              <div className={styles.head}>
                <h2>{ar ? "سجل الإعداد" : "Onboarding register"}</h2>
                <span className={styles.role}>{data.profiles.length}</span>
              </div>
              {!data.profiles.length ? (
                <div className={styles.empty}>No onboarding profile yet.</div>
              ) : (
                <div className={styles.cards}>
                  {data.profiles.map((p) => (
                    <article className={styles.card} key={p.id}>
                      <header>
                        <div>
                          <small>{p.registrationReference}</small>
                          <h3>{label(p.partnerType)}</h3>
                        </div>
                        <span className={styles.role}>{label(p.status)}</span>
                      </header>
                      <p>
                        {JSON.parse(p.serviceAreasJson).join(", ")} ·{" "}
                        {JSON.parse(p.fulfilmentModesJson).join(", ")}
                      </p>
                      <div className={styles.meta}>
                        <span>licence {p.licenceReference}</span>
                        <span>revision {p.version}</span>
                        <span>organization activated: no</span>
                      </div>
                      {["draft", "returned"].includes(p.status) && (
                        <div className={styles.actions}>
                          <button
                            className={styles.primary}
                            disabled={busy}
                            onClick={() =>
                              void post(
                                {
                                  action: "submit",
                                  profileId: p.id,
                                  version: p.version,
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
