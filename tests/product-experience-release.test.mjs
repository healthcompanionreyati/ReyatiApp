import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the product experience release is loaded after legacy presentation layers", async () => {
  const layout = await source("app/layout.tsx");
  const overhaul = layout.indexOf('import "./qivaya-overhaul.css"');
  const release = layout.indexOf('import "./product-experience-release.css"');
  const stability = layout.indexOf('import "./ui-stability.css"');
  assert.ok(overhaul >= 0);
  assert.ok(release > overhaul);
  assert.ok(stability > release);
});

test("final route contracts protect the reported patient provider and audit layouts", async () => {
  const css = await source("app/ui-stability.css");
  for (const selector of [
    ".wallet-shell .wallet-hero",
    ".providers-shell .provider-results",
    ".provider-shell.provider-live-shell",
    ".audit-shell .audit-main",
    ".wallet-operations-experience",
  ]) assert.match(css, new RegExp(selector.replaceAll(".", "\\.")));
  assert.match(css, /grid-template-columns: 260px minmax\(0, 1fr\)/);
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /@media \(max-width: 900px\)/);
});

test("patient journeys use one shared responsive navigation contract", async () => {
  assert.match(await source("app/layout.tsx"), /<GlobalChrome\s*\/>/);
  for (const page of ["app/page.tsx", "app/providers/page.tsx", "app/appointments/page.tsx", "app/wallet/page.tsx", "app/family/page.tsx", "app/payments/page.tsx", "app/support/page.tsx", "app/notifications/page.tsx"]) {
    assert.doesNotMatch(await source(page), /PatientHeader/);
  }
  assert.doesNotMatch(await source("app/documents/page.tsx"), /PatientHeader/);
  const documents = await source("app/documents/page.tsx");
  const family = await source("app/family/page.tsx");
  assert.doesNotMatch(documents, /documents-header/);
  assert.doesNotMatch(family, /family-header/);
  const header = await source("app/components/PatientHeader.tsx");
  assert.match(header, /import Image from "next\/image"/);
  assert.match(header, /active === "account"/);
});

test("refined care utilities use the owned Qivaya workspace instead of legacy page shells", async () => {
  for (const page of ["app/wallet/page.tsx", "app/family/page.tsx", "app/payments/page.tsx", "app/support/page.tsx"]) {
    const code = await source(page);
    assert.match(code, /<Workspace>/);
    assert.match(code, /<PageHeading/);
    assert.match(code, /operations\.module\.css/);
    assert.doesNotMatch(code, /PatientHeader|payments-header|family-workspace|support-workspace|wallet-live-list/);
  }
});

test("profile, preference and document workspaces share global chrome and scoped foundations", async () => {
  for (const page of ["app/documents/page.tsx", "app/account/profile/page.tsx", "app/notification-preferences/page.tsx", "app/settings/accessibility/page.tsx"]) {
    const code = await source(page);
    assert.match(code, /<PageHeading/);
    assert.match(code, /operations\.module\.css/);
    assert.doesNotMatch(code, /PatientHeader|className=\{styles\.(?:top|hero|shell)\}/);
  }
});

test("account trust-center routes use the shared Qivaya workspace without duplicate headers", async () => {
  for (const page of ["app/account/security/page.tsx", "app/settings/communications/page.tsx", "app/privacy-rights/page.tsx", "app/consents/page.tsx"]) {
    const code = await source(page);
    assert.match(code, /<PageHeading/);
    assert.match(code, /operations\.module\.css/);
    assert.match(code, /trust-center\.module\.css/);
    assert.doesNotMatch(code, /PatientHeader|communication-settings-header|communication-settings-hero|className=\{styles\.(?:top|hero|shell)\}/);
  }
});

test("patient health-information workspaces share one responsive Qivaya foundation", async () => {
  for (const page of ["app/health-profile/page.tsx", "app/emergency-profile/page.tsx", "app/components/PersonalTrackingWorkspace.tsx"]) {
    const code = await source(page);
    assert.match(code, /<PageHeading/);
    assert.match(code, /operations\.module\.css/);
    assert.match(code, /health-workspace\.module\.css/);
    assert.doesNotMatch(code, /PatientHeader|className=\{styles\.(?:top|hero|shell)\}/);
  }
  const tracking = await source("app/components/PersonalTrackingWorkspace.tsx");
  for (const moduleName of ["immunizations", "screening_history", "health_measurements", "symptom_journal", "wellness_journal"]) {
    assert.match(tracking, new RegExp(moduleName));
  }
  assert.doesNotMatch(await source("app/emergency-profile/page.tsx"), /ريّاتي|رياتي/);
});

test("patient and provider appointment journeys share one compact Qivaya workspace", async () => {
  const journey = await source("app/components/AppointmentJourneyWorkspace.tsx");
  const css = await source("app/appointment-journey.module.css");
  assert.match(journey, /<PageHeading/);
  assert.match(journey, /<QivayaWorkspace>/);
  assert.match(journey, /operations\.module\.css/);
  assert.doesNotMatch(journey, /styles\.(?:shell|top|hero|boundary)|<header className=\{styles\.top\}/);
  assert.doesNotMatch(journey, /ريّاتي|رياتي/);
  for (const moduleName of ["pre_visit_intake", "preparation_guides", "accommodation_requests", "post_visit_actions", "care_timeline"]) {
    assert.match(journey, new RegExp(moduleName));
  }
  assert.match(css, /grid-template-columns: minmax\(18rem, \.82fr\) minmax\(0, 1\.18fr\)/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}/);
});

test("wallet operations and integration assurance share the global Qivaya workspace", async () => {
  for (const component of ["app/components/HealthWalletOperationsWorkspace.tsx", "app/components/IntegrationAssuranceWorkspace.tsx"]) {
    const code = await source(component);
    assert.match(code, /<PageHeading/);
    assert.match(code, /<QivayaWorkspace>/);
    assert.match(code, /operations\.module\.css/);
    assert.doesNotMatch(code, /styles\.(?:shell|top|hero|boundary)|<header className=\{styles\.top\}/);
  }
  const wallet = await source("app/components/HealthWalletOperationsWorkspace.tsx");
  for (const moduleName of ["document_capture", "record_index", "sharing_directives", "access_history", "data_quality"]) assert.match(wallet, new RegExp(moduleName));
  const assurance = await source("app/components/IntegrationAssuranceWorkspace.tsx");
  for (const moduleName of ["api_clients", "webhook_endpoints", "partner_conformance", "terminology_sets", "patient_match_exceptions"]) assert.match(assurance, new RegExp(moduleName));
});

test("readiness lifecycle and integration operations use the global Qivaya workspace", async () => {
  for (const component of [
    "app/components/ReleaseTwoReadinessWorkspace.tsx",
    "app/components/IntegrationLifecycleWorkspace.tsx",
    "app/components/IntegrationOperationsWorkspace.tsx",
  ]) {
    const code = await source(component);
    assert.match(code, /<PageHeading/);
    assert.match(code, /<QivayaWorkspace>/);
    assert.match(code, /operations\.module\.css/);
    assert.match(code, /id="main-content"/);
    assert.doesNotMatch(code, /styles\.(?:shell|top|hero|boundary)|<header className=\{styles\.top\}|setLang/);
  }
  const css = await source("app/appointment-journey.module.css");
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|\.top\s*\{|\.hero\s*\{|\.shell\s*\{/);
});

test("document governance routes share one complete responsive token contract", async () => {
  for (const component of [
    "app/components/DocumentAcceptanceWorkspace.tsx",
    "app/components/DocumentChangeControlWorkspace.tsx",
    "app/components/DocumentPreflightWorkspace.tsx",
    "app/components/DocumentReleaseWorkspace.tsx",
  ]) {
    assert.match(await source(component), /document-change-control-workspace\.module\.css/);
  }

  const css = await source("app/components/document-change-control-workspace.module.css");
  for (const selector of [
    ".shell",
    ".side",
    ".workspace",
    ".top",
    ".hero",
    ".metrics",
    ".cards",
    ".split",
    ".runtimeSummary",
    ".checks",
    ".stageList",
    ".control",
    ".queue",
    ".detail",
  ]) assert.match(css, new RegExp(`\\${selector}\\b`));

  assert.match(css, /\.side > a \{ display: none; \}/);
  assert.match(css, /\.side nav \{[\s\S]*?display: flex;[\s\S]*?flex-wrap: wrap;/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.match(css, /overflow-x: auto/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|grid-template-columns:\s*(?:265|290)px/);
});

test("verification, workforce and coverage routes share one bounded Qivaya layout", async () => {
  const routes = [
    "app/provider/credentials/page.tsx",
    "app/provider/organization-verification/page.tsx",
    "app/provider/workforce-credentials/page.tsx",
    "app/provider/clinical-privileges/page.tsx",
    "app/provider/leave-planning/page.tsx",
    "app/provider/coverage-assignments/page.tsx",
    "app/admin/verification-lifecycle/page.tsx",
    "app/admin/workforce-governance/page.tsx",
    "app/admin/coverage-governance/page.tsx",
  ];
  for (const route of routes) assert.match(await source(route), /verification-lifecycle\.module\.css/);

  const css = await source("app/provider/credentials/verification-lifecycle.module.css");
  assert.match(css, /\.top \{ display: none; \}/);
  assert.match(css, /width: min\(100%, var\(--qv-content\)\)/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.match(css, /var\(--qv-inverse-surface\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)/);
});

test("provider operations and assurance suites use global chrome and resilient content geometry", async () => {
  const providerRoutes = [
    "app/partner/settlements/page.tsx",
    "app/partner/onboarding/page.tsx",
    "app/provider/schedule-rules/page.tsx",
    "app/provider/team-access/page.tsx",
    "app/admin/partner-governance/page.tsx",
    "app/admin/provider-operations-governance/page.tsx",
  ];
  const assuranceRoutes = [
    "app/admin/document-assurance/page.tsx",
    "app/admin/document-incidents/page.tsx",
    "app/admin/document-release/page.tsx",
    "app/admin/payment-assurance/page.tsx",
    "app/admin/payment-incidents/page.tsx",
  ];
  for (const route of providerRoutes) assert.match(await source(route), /provider-operations\.module\.css/);
  for (const route of assuranceRoutes) assert.match(await source(route), /@\/app\/payment-operations\.module\.css/);

  const providerCss = await source("app/provider/team-access/provider-operations.module.css");
  const assuranceCss = await source("app/payment-operations.module.css");
  assert.match(providerCss, /\.top \{ display: none; \}/);
  assert.match(assuranceCss, /\.top,\s*\n\.topbar,\s*\n\.side \{ display: none; \}/);
  for (const css of [providerCss, assuranceCss]) {
    assert.match(css, /width: min\(100%, var\(--qv-content\)\)/);
    assert.match(css, /@media \(max-width: 64rem\)/);
    assert.match(css, /@media \(max-width: 42rem\)/);
    assert.match(css, /var\(--qv-inverse-surface\)/);
    assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)/);
  }
});

test("four clinical-service journeys share one global Qivaya workspace contract", async () => {
  const services = ["diagnostic-imaging", "insurance", "laboratory", "pharmacy"];
  const routes = services.flatMap((service) => [
    `app/${service}/page.tsx`,
    `app/provider/${service}/page.tsx`,
    `app/partner/${service}/page.tsx`,
    `app/admin/${service}/page.tsx`,
  ]);
  for (const route of routes) assert.match(await source(route), /@\/app\/clinical-services\.module\.css/);

  const css = await source("app/clinical-services.module.css");
  assert.match(css, /\.top,\s*\n\.side,\s*\n\.work > header \{ display: none; \}/);
  assert.match(css, /width: min\(100%, var\(--qv-content\)\)/);
  assert.match(css, /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 18rem\), 1fr\)\)/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)/);
});

test("patient clinical and continuity journeys use global chrome and explicit application states", async () => {
  const patientRoutes = await Promise.all([
    "app/diagnostic-imaging/page.tsx",
    "app/insurance/page.tsx",
    "app/laboratory/page.tsx",
    "app/pharmacy/page.tsx",
    "app/encounter-follow-up/page.tsx",
  ].map(source));

  for (const route of patientRoutes) {
    assert.match(route, /<Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<WorkspaceState/);
    assert.match(route, /<InlineNote/);
    assert.doesNotMatch(route, /qivaya-logo|specialist-patient-shell|clinical-module-experience|className=\{styles\.(?:top|hero|shell)\}/);
    assert.doesNotMatch(route, /style=\{\{/);
  }

  for (const route of patientRoutes.slice(0, 4)) {
    assert.match(route, /<Surface(?:\s|>)/);
    assert.match(route, /<StatusBadge/);
  }
  assert.match(patientRoutes[4], /<SectionHeading/);
  assert.match(patientRoutes[4], /className=\{styles\.metrics\}/);
});

test("care operations share one responsive Qivaya workspace across every role", async () => {
  const routes = [
    "app/benefits/page.tsx", "app/partner/benefits/page.tsx", "app/admin/benefits/page.tsx",
    "app/care-plan/page.tsx", "app/provider/care-plans/page.tsx", "app/admin/care-plans/page.tsx",
    "app/complaints/page.tsx", "app/admin/complaints/page.tsx",
    "app/encounter-follow-up/page.tsx", "app/provider/encounter-continuity/page.tsx", "app/admin/encounter-continuity/page.tsx",
    "app/facilities/page.tsx", "app/provider/facility-profile/page.tsx", "app/admin/facility-directory/page.tsx",
    "app/home-care/page.tsx", "app/partner/home-care/page.tsx", "app/admin/home-care/page.tsx",
    "app/queue/page.tsx", "app/provider/queue/page.tsx", "app/admin/queue/page.tsx",
    "app/reviews/page.tsx", "app/provider/reviews/page.tsx", "app/admin/reviews/page.tsx",
    "app/sample-collection/page.tsx", "app/partner/sample-collection/page.tsx", "app/admin/sample-collection/page.tsx",
    "app/saved-care/page.tsx", "app/admin/saved-care/page.tsx",
    "app/service-status/page.tsx", "app/admin/service-status/page.tsx",
  ];
  for (const route of routes) assert.match(await source(route), /@\/app\/care-operations\.module\.css/);

  const css = await source("app/care-operations.module.css");
  assert.match(css, /\.top,\s*\n\.topbar,\s*\n\.side,\s*\n\.work > header \{ display: none; \}/);
  assert.match(css, /width: min\(100%, var\(--qv-content\)\)/);
  assert.match(css, /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 18rem\), 1fr\)\)/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)/);
});

test("payment lifecycle routes share one responsive Qivaya control system", async () => {
  const routes = [
    "app/admin/document-activation/page.tsx",
    "app/admin/document-assurance/page.tsx",
    "app/admin/document-incidents/page.tsx",
    "app/admin/document-release/page.tsx",
    "app/admin/finance-controls/page.tsx",
    "app/admin/payment-acceptance/page.tsx",
    "app/admin/payment-activation/page.tsx",
    "app/admin/payment-assurance/page.tsx",
    "app/admin/payment-disputes/page.tsx",
    "app/admin/payment-go-live/page.tsx",
    "app/admin/payment-incidents/page.tsx",
    "app/admin/payment-lifecycle-rehearsal/page.tsx",
    "app/admin/payment-receipts/page.tsx",
    "app/admin/payment-reconciliation/page.tsx",
    "app/payment-receipts/page.tsx",
    "app/payment-support/page.tsx",
  ];
  for (const route of routes) assert.match(await source(route), /@\/app\/payment-operations\.module\.css/);

  const css = await source("app/payment-operations.module.css");
  assert.match(css, /\.top,\s*\n\.topbar,\s*\n\.side \{ display: none; \}/);
  assert.match(css, /width: min\(100%, var\(--qv-content\)\)/);
  assert.match(css, /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 18rem\), 1fr\)\)/);
  assert.match(css, /overflow-x: auto/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)/);
});

test("high-density admin governance routes share one resilient Qivaya workspace", async () => {
  const routes = [
    "app/admin/document-governance-setup/page.tsx",
    "app/admin/document-launch/page.tsx",
    "app/admin/pilot-activation/page.tsx",
    "app/admin/pilot-participant-rehearsal/page.tsx",
    "app/admin/patient-profiles/page.tsx",
    "app/admin/catalogue/page.tsx",
    "app/admin/release-controls/page.tsx",
    "app/admin/policy-templates/page.tsx",
  ];
  for (const route of routes) assert.match(await source(route), /@\/app\/admin-governance\.module\.css/);

  const css = await source("app/admin-governance.module.css");
  assert.match(css, /\.side,\s*\n\.sidebar,\s*\n\.top,\s*\n\.topbar,\s*\n\.mobileBrand \{ display: none; \}/);
  assert.match(css, /width: min\(100%, var\(--qv-content\)\)/);
  assert.match(css, /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 18rem\), 1fr\)\)/);
  assert.match(css, /@media \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)/);
});

test("privacy, profile and content governance use the shared admin workspace", async () => {
  const routes = [
    "app/admin/consents/page.tsx",
    "app/admin/notification-preferences/page.tsx",
    "app/admin/privacy-rights/page.tsx",
    "app/admin/health-content/page.tsx",
    "app/admin/account-security/page.tsx",
    "app/admin/emergency-profile/page.tsx",
    "app/admin/accessibility-settings/page.tsx",
    "app/admin/health-profile/page.tsx",
  ];
  for (const route of routes) assert.match(await source(route), /@\/app\/admin-governance\.module\.css/);

  const css = await source("app/admin-governance.module.css");
  assert.match(css, /\.adminShell \{/);
  assert.match(css, /\.policyForm,[\s\S]*?\.adminForm \{/);
  assert.match(css, /\.tableWrap \{[\s\S]*?overflow-x: auto/);
  assert.match(css, /\.policyCopy \{[\s\S]*?repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 42rem\) \{[\s\S]*?\.policyForm,[\s\S]*?\.adminForm,[\s\S]*?\.policyCopy,[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}|font-family:\s*(?:Arial|Manrope)|!important/);
});

test("core platform consoles share the global admin layout without collapsed text", async () => {
  const routes = [
    "app/admin/page.tsx",
    "app/admin/organizations/page.tsx",
    "app/admin/verification/page.tsx",
    "app/admin/finance/page.tsx",
    "app/admin/moderation/page.tsx",
  ];
  for (const route of routes) {
    const page = await source(route);
    if (route === "app/admin/page.tsx") {
      assert.match(page, /data-ui-workspace="admin"/);
      assert.match(page, /<Workspace>/);
    } else assert.match(page, /<AdminOperationsWorkspace/);
  }
  assert.match(await source("app/components/AdminOperationsWorkspace.tsx"), /data-ui-admin-operations=\{role === "admin" \|\| undefined\}/);

  const css = await source("app/ui/system.css");
  for (const selector of [
    ".orgops-shell",
    ".verify-shell",
    ".accessops-shell",
    ".audit-shell",
    ".finance-shell",
    ".moderation-shell",
    ".ops-health-shell",
  ]) assert.match(css, new RegExp(selector.replaceAll(".", "\\.")));
  assert.match(css, /Core platform consoles: one explicit layout owner/);
  assert.match(css, /\[data-ui-admin-content\]/);
  assert.match(css, /container-type: inline-size/);
  assert.match(css, /grid-template-columns: minmax\(0, 1\.4fr\) minmax\(20rem, \.6fr\)/);
  assert.match(css, /overflow-wrap: break-word/);
  assert.match(css, /word-break: normal/);
  assert.match(css, /@container \(max-width: 64rem\)/);
  assert.match(css, /@media \(max-width: 42rem\)/);
});

test("connected-care journeys share one responsive layout and state contract", async () => {
  const routes = {
    virtual: [
      "app/virtual-care/page.tsx",
      "app/provider/virtual-care/page.tsx",
      "app/admin/virtual-care/page.tsx",
    ],
    message: [
      "app/messages/page.tsx",
      "app/provider/messages/page.tsx",
      "app/admin/messaging/page.tsx",
    ],
    referral: [
      "app/referrals/page.tsx",
      "app/provider/referrals/page.tsx",
      "app/admin/referrals/page.tsx",
    ],
    wait: [
      "app/waitlist/page.tsx",
      "app/provider/waitlist/page.tsx",
      "app/admin/waitlist/page.tsx",
    ],
  };
  for (const [family, paths] of Object.entries(routes)) {
    for (const route of paths) assert.match(await source(route), new RegExp(`className="${family}`));
  }

  const css = await source("app/ui/system.css");
  assert.match(css, /Connected care journeys: one token-owned layout/);
  assert.match(css, /container: qv-connected-care \/ inline-size/);
  for (const selector of [".virtual-shell", ".message-shell", ".referral-shell", ".wait-shell", ".wait-console"]) {
    assert.match(css, new RegExp(selector.replaceAll(".", "\\.")));
  }
  assert.match(css, /max-width: var\(--qv-content\)/);
  assert.match(css, /grid-template-columns: minmax\(16rem, \.38fr\) minmax\(0, \.62fr\)/);
  assert.match(css, /background: var\(--qv-danger-soft\)/);
  assert.match(css, /background: var\(--qv-success-soft\)/);
  assert.match(css, /overflow-wrap: break-word/);
  assert.match(css, /word-break: normal/);
  assert.match(css, /@container qv-connected-care \(max-width: 64rem\)/);
  assert.match(css, /@container qv-connected-care \(max-width: 42rem\)/);
});

test("application states and residual layout spacing use shared scoped contracts", async () => {
  const [state, stateCss, loading, recovery, layout, carePlan, savedCare, paymentIncidents] = await Promise.all([
    source("app/ui/SystemState.tsx"),
    source("app/ui/system-state.module.css"),
    source("app/loading.tsx"),
    source("app/components/RecoveryScreen.tsx"),
    source("app/layout.tsx"),
    source("app/care-plan/page.tsx"),
    source("app/saved-care/page.tsx"),
    source("app/admin/payment-incidents/page.tsx"),
  ]);
  assert.match(state, /data-state=\{tone\}/);
  assert.match(state, /role=\{loading \? "status" : "alert"\}/);
  assert.match(stateCss, /container: qv-system-state \/ inline-size/);
  assert.match(stateCss, /@container qv-system-state \(max-width: 30rem\)/);
  assert.match(stateCss, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(loading, /<SystemState/);
  assert.match(recovery, /<SystemState/);
  assert.doesNotMatch(layout, /recovery\.css|route-loading\.css/);
  assert.doesNotMatch(carePlan, /style=\{\{marginTop:/);
  assert.doesNotMatch(savedCare, /style=\{\{marginTop:/);
  assert.doesNotMatch(paymentIncidents, /style=\{\{ gridTemplateColumns:/);
});

test("provider and platform access states share one zoom-safe bilingual boundary", async () => {
  const [workspace, css, ...routes] = await Promise.all([
    source("app/ui/Workspace.tsx"),
    source("app/ui/workspace.module.css"),
    ...[
      "app/provider/page.tsx",
      "app/provider/patients/page.tsx",
      "app/provider/insights/page.tsx",
      "app/admin/page.tsx",
      "app/admin/operations/page.tsx",
      "app/admin/audit/page.tsx",
      "app/admin/access/page.tsx",
      "app/admin/verification/page.tsx",
      "app/admin/finance/page.tsx",
      "app/admin/moderation/page.tsx",
    ].map(source),
  ]);
  assert.match(workspace, /export function WorkspaceState/);
  assert.match(workspace, /role=\{urgent \? "alert" : "status"\}/);
  assert.match(workspace, /aria-live=\{urgent \? "assertive" : "polite"\}/);
  assert.match(workspace, /aria-busy=\{tone === "loading" \|\| undefined\}/);
  assert.match(css, /\.workspace :where\(h1, h2, h3, p, small, label, li, dt, dd\)/);
  assert.match(css, /\.workspaceState \{[\s\S]*?grid-template-columns: 3rem minmax\(0, 1fr\) auto/);
  assert.match(css, /@media \(max-width: 40rem\)[\s\S]*?\.workspaceState > \[data-qv-action\]/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  for (const route of routes) assert.match(route, /<WorkspaceState/);
});

test("partner entry and programme readiness use the global workspace contract", async () => {
  const [entry, programme, css, accessibility] = await Promise.all([
    source("app/partner/page.tsx"),
    source("app/partner/program/page.tsx"),
    source("app/partner/partner-workspace.module.css"),
    source("app/components/AccessibilitySync.tsx"),
  ]);
  for (const route of [entry, programme]) {
    assert.match(route, /<Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<WorkspaceState/);
    assert.match(route, /<Surface/);
    assert.match(route, /<StatusBadge/);
    assert.doesNotMatch(route, /qivaya-logo|partner-sidebar|program-sidebar|partner-top|program-top/);
    assert.doesNotMatch(route, /style=\{\{/);
  }
  assert.match(entry, /data\.workspaceEnabled/);
  assert.match(entry, /data\.financialActionsEnabled/);
  assert.match(programme, /data\.sources\.some/);
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 56rem\)/);
  assert.match(css, /@media \(max-width: 40rem\)/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}|rgba?\(/i);
  assert.doesNotMatch(accessibility, /partner-live-state|programme-live-state/);
});

test("dense route selectors cannot collide with generated workspace module names", async () => {
  const stylesheets = await Promise.all([
    "app/dense-care-journey-release.css",
    "app/dense-clinical-services-release.css",
    "app/dense-finance-provider-release.css",
    "app/dense-partner-admin-operations-release.css",
    "app/dense-provider-care-delivery-release.css",
    "app/dense-records-document-release.css",
    "app/dense-route-release.css",
  ].map(source));
  const unsafeGeneratedNameMatch = /\[class\*="(?:workspace|main|content|console|library)"\]/;
  for (const css of stylesheets) assert.doesNotMatch(css, unsafeGeneratedNameMatch);
  assert.ok(stylesheets.some((css) => css.includes("[data-qv-workspace]")));
  assert.ok(stylesheets.some((css) => css.includes('[class$="__workspace"]')));
});

test("provider analytics and dynamic progress use one accessible global contract", async () => {
  const [workspace, workspaceCss, analyticsCss, experience, insights, finance, launch, pilot] = await Promise.all([
    source("app/ui/Workspace.tsx"),
    source("app/ui/workspace.module.css"),
    source("app/provider/provider-analytics.module.css"),
    source("app/provider/experience/page.tsx"),
    source("app/provider/insights/page.tsx"),
    source("app/admin/finance/page.tsx"),
    source("app/admin/document-launch/page.tsx"),
    source("app/admin/pilot-activation/page.tsx"),
  ]);
  assert.match(workspace, /export function ProgressMeter/);
  assert.match(workspace, /<progress/);
  assert.match(workspace, /data-qv-progress/);
  assert.match(workspaceCss, /\.meter::-webkit-progress-value/);
  assert.match(workspaceCss, /\.meter_vertical/);
  for (const route of [experience, insights]) {
    assert.match(route, /<Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<WorkspaceState/);
    assert.match(route, /<ProgressMeter/);
    assert.doesNotMatch(route, /experience-console|insights-shell|insights-sidebar|insights-top/);
  }
  for (const route of [experience, insights, finance, launch, pilot]) {
    assert.doesNotMatch(route, /style=\{\{/);
    assert.match(route, /ProgressMeter/);
  }
  assert.match(analyticsCss, /grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(analyticsCss, /@media \(max-width: 64rem\)/);
  assert.match(analyticsCss, /@media \(max-width: 42rem\)/);
  assert.doesNotMatch(analyticsCss, /#[0-9a-f]{3,8}|rgba?\(/i);
});

test("identity, content and aggregate-governance surfaces use global chrome and tokens", async () => {
  const [identity, library, libraryCss, ...governanceRoutes] = await Promise.all([
    source("app/account/identity/[[...user-profile]]/page.tsx"),
    source("app/health-library/page.tsx"),
    source("app/health-library/health-library.module.css"),
    ...[
      "app/admin/accessibility-settings/page.tsx",
      "app/admin/account-security/page.tsx",
      "app/admin/notification-preferences/page.tsx",
      "app/admin/health-content/page.tsx",
    ].map(source),
  ]);
  for (const route of [identity, library, ...governanceRoutes]) {
    assert.match(route, /<Workspace/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<InlineNote/);
    assert.doesNotMatch(route, /qivaya-logo|className=\{styles\.(?:top|hero|shell)\}|setLang/);
  }
  assert.match(identity, /colorPrimary: "var\(--qv-primary\)"/);
  assert.doesNotMatch(identity, /#[0-9a-f]{3,8}|rgba?\(/i);
  assert.match(library, /مكتبة كيفايا الصحية/);
  assert.match(library, /<WorkspaceState/);
  assert.match(libraryCss, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\) auto/);
  assert.match(libraryCss, /@media \(max-width: 48rem\)/);
  assert.doesNotMatch(libraryCss, /@layer legacy|#[0-9a-f]{3,8}|rgba?\(/i);
});

test("patient care coordination routes retire duplicate chrome and oversized heroes", async () => {
  const routes = await Promise.all([
    "app/facilities/page.tsx",
    "app/queue/page.tsx",
    "app/care-plan/page.tsx",
    "app/home-care/page.tsx",
    "app/service-status/page.tsx",
  ].map(source));
  for (const route of routes) {
    assert.match(route, /<Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.doesNotMatch(route, /qivaya-logo|className=\{(?:styles|s)\.(?:top|topbar|header|hero|shell)\}|setLang/);
  }
  for (const route of [routes[0], routes[1], routes[4]]) assert.match(route, /<WorkspaceState/);
  for (const route of routes) assert.match(route, /<InlineNote/);
  assert.match(routes[0], /<Action type="submit"/);
  assert.match(routes[4], /حالة خدمات كيفايا/);
});

test("patient trust and convenience routes use the shared workspace contract", async () => {
  const routes = await Promise.all([
    "app/benefits/page.tsx",
    "app/complaints/page.tsx",
    "app/reviews/page.tsx",
    "app/sample-collection/page.tsx",
    "app/saved-care/page.tsx",
  ].map(source));
  for (const route of routes) {
    assert.match(route, /<(?:App)?Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<InlineNote/);
    assert.match(route, /<WorkspaceState/);
    assert.doesNotMatch(route, /qivaya-logo|className=\{styles\.(?:top|topbar|header|hero|shell)\}|setLang/);
  }
  assert.match(routes[0], /Strict health-data separation/);
  assert.match(routes[1], /This is not an emergency channel/);
  assert.match(routes[2], /every publication decision is made by a person/);
  assert.match(routes[3], /Minimum necessary collection details/);
  assert.match(routes[4], /No clinical-quality ranking/);
});

test("patient communication and financial records retire duplicate route chrome", async () => {
  const routes = await Promise.all([
    "app/messages/page.tsx",
    "app/virtual-care/page.tsx",
    "app/payment-support/page.tsx",
    "app/payment-receipts/page.tsx",
  ].map(source));
  for (const route of routes) {
    assert.match(route, /<Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<InlineNote/);
    assert.match(route, /<WorkspaceState/);
    assert.doesNotMatch(route, /setLang|className=(?:"(?:message|virtual)-(?:header|hero)"|\{styles\.(?:top|hero)\})/);
  }
  assert.match(routes[0], /Appointment-bound follow-up/);
  assert.match(routes[1], /Video is not activated yet/);
  assert.match(routes[2], /Controlled financial review/);
  assert.match(routes[3], /The in-app Qivaya record is authoritative/);
});

test("patient decisions and lifecycle routes use one global interface hierarchy", async () => {
  const dynamicRoutes = await Promise.all([
    "app/experience/page.tsx",
    "app/family/dependents/page.tsx",
    "app/medication-reminders/page.tsx",
    "app/navigator/page.tsx",
    "app/referrals/page.tsx",
    "app/waitlist/page.tsx",
  ].map(source));
  const directory = await source("app/journeys/page.tsx");
  for (const route of [...dynamicRoutes, directory]) {
    assert.match(route, /<Workspace>/);
    assert.match(route, /<PageHeading/);
    assert.match(route, /<InlineNote/);
    assert.doesNotMatch(route, /setLang|qivaya-logo|<header\b|className="(?:experience|wallet|navigator|referral|wait|journey)-(?:header|hero|footer)"/);
  }
  for (const route of dynamicRoutes) assert.match(route, /<WorkspaceState/);
  assert.match(dynamicRoutes[0], /Private by design/);
  assert.match(dynamicRoutes[1], /No automatic care access/);
  assert.match(dynamicRoutes[2], /Use only instructions from your clinician or pharmacist/);
  assert.match(dynamicRoutes[3], /A CARE STARTING POINT — NOT A DIAGNOSIS/);
  assert.match(dynamicRoutes[4], /Referrals are not for emergencies/);
  assert.match(dynamicRoutes[5], /You stay in control/);
  assert.match(directory, /mapped destinations/);
});

test("all ten experience areas have explicit route-scoped geometry", async () => {
  const css = await source("app/product-experience-release.css");
  for (const selector of [
    ".home-experience",
    ".providers-shell",
    ".appointments-shell",
    ".wallet-shell",
    ".documents-shell",
    ".family-shell",
    ".notification-shell",
    ".provider-shell.provider-live-shell",
    ".admin-shell.live-admin-shell",
    ".auth-shell",
    ".account-profile-experience",
    ".accessibility-settings-experience",
  ]) assert.match(css, new RegExp(selector.replaceAll(".", "\\.")));
  assert.match(css, /@media \(max-width: 820px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /overflow-x: clip/);
  assert.match(css, /:focus-visible/);
});

test("mobile role workspaces collapse navigation without narrowing their main content", async () => {
  const css = await source("app/product-experience-release.css");
  const dock = await source("app/components/MobileDock.tsx");
  assert.match(css, /\.provider-shell\.provider-live-shell,[\s\S]*?\.admin-shell\.live-admin-shell,[\s\S]*?\.ops-health-shell[\s\S]*?display: block/);
  assert.match(css, /\.provider-live-shell \.provider-sidebar,[\s\S]*?\.live-admin-shell \.live-admin-sidebar,[\s\S]*?\.ops-health-shell \.ops-health-side[\s\S]*?display: none/);
  assert.match(css, /\.mobile-dock[\s\S]*?backdrop-filter: blur/);
  assert.match(dock, /providerRoute = path === "\/provider" \|\| path\.startsWith\("\/provider\/"\)/);
  assert.doesNotMatch(dock, /if \(path\.startsWith\("\/provider"\)\)/);
});

test("fixed admin navigation cannot collapse the production workspace column", async () => {
  const css = await source("app/product-experience-release.css");
  assert.match(css, /\.live-admin-shell \.admin-main \{[\s\S]*?grid-column: 2;[\s\S]*?margin-inline-start: 0;[\s\S]*?width: 100%;/);
  assert.match(css, /@media \(max-width: 1000px\) \{[\s\S]*?\.admin-shell\.live-admin-shell \{[\s\S]*?display: block;[\s\S]*?\.live-admin-shell \.admin-main \{[\s\S]*?grid-column: auto;/);
});
