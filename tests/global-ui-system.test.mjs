import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import postcss from "postcss";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");
function loadNavigation(file = "lib/ui-navigation.ts") {
  const exports = {};
  const compiled = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  runInNewContext(compiled, {
    exports,
    require: (name) => loadNavigation(`${dirname(file)}/${name}.ts`),
  });
  return exports;
}
const navigation = loadNavigation();

test("workspace classification never treats the patient directory as a provider console", () => {
  for (const route of [
    "/",
    "/providers",
    "/providers/123",
    "/wallet",
    "/account/profile",
  ])
    assert.equal(navigation.workspaceFor(route), "patient");
  for (const role of ["provider", "admin", "partner"]) {
    assert.equal(navigation.workspaceFor(`/${role}`), role);
    assert.equal(navigation.workspaceFor(`/${role}/settings`), role);
  }
  for (const route of [
    "/auth",
    "/sign-in",
    "/sign-in/factor-one",
    "/sign-up",
    "/demo",
  ])
    assert.equal(navigation.workspaceFor(route), null);
});

test("mobile navigation has compact labels without replacing full accessible names", () => {
  for (const role of ["patient", "provider", "admin", "partner"]) {
    for (const item of navigation.navigationFor(role).primary.slice(0, 4)) {
      const label = navigation.dockLabel(item, "en");
      assert.ok(
        label.length <= 10,
        `${role}: ${label} is too long for a mobile slot`,
      );
      assert.ok(navigation.dockLabel(item, "ar"));
    }
  }
  assert.match(
    read("app/ui/GlobalChrome.tsx"),
    /aria-label=\{ar \? item\.ar : item\.en\}/,
  );
  assert.match(
    read("app/ui/system.css"),
    /\.event-table > button > \* \{ display: block/,
  );
  assert.match(
    read("app/ui/system.css"),
    /flex-direction: row; min-height: 0; height: auto/,
  );
});

test("the shared shell and workspaces reflow from available space without competing desktop controls", () => {
  const chrome = read("app/ui/GlobalChrome.tsx");
  const navigationCss = read("app/ui/navigation.module.css");
  const workspaceCss = read("app/ui/workspace.module.css");
  const careCss = read("app/ui/care.module.css");
  const inboxCss = read("app/ui/inbox.module.css");
  const operationsCss = read("app/ui/operations.module.css");

  assert.match(chrome, /identityInitials/);
  assert.match(chrome, /aria-hidden="true"/);
  assert.match(navigationCss, /\.header \.menuButton \{ display: none;/);
  assert.match(
    navigationCss,
    /@media \(max-width: 58\.75rem\)[\s\S]*?\.header \.menuButton \{ display: inline-flex;/,
  );
  assert.match(workspaceCss, /container: qv-workspace \/ inline-size/);
  assert.match(
    workspaceCss,
    /section, article, aside, header, footer, form, fieldset, div/,
  );
  for (const css of [careCss, inboxCss, operationsCss]) {
    assert.match(css, /@container qv-workspace/);
  }
});

test("shared navigation contains real destinations, translated labels and no duplicate role entries", () => {
  for (const role of ["patient", "provider", "admin", "partner"]) {
    const { primary, groups } = navigation.navigationFor(role);
    const entries = [...primary, ...groups.flatMap((group) => group.items)];
    const seen = new Set();
    for (const item of entries) {
      assert.ok(item.en && item.ar, `${role}: translated label`);
      assert.ok(item.href.startsWith("/") && !item.href.startsWith("//"));
      assert.ok(
        existsSync(
          resolve(root, `app${item.href === "/" ? "" : item.href}/page.tsx`),
        ),
        `${role}: missing ${item.href}`,
      );
      assert.equal(
        seen.has(item.href),
        false,
        `${role}: duplicate ${item.href}`,
      );
      seen.add(item.href);
    }
  }
  assert.equal(
    navigation.isActiveRoute("/provider/services", "/provider"),
    false,
  );
  assert.equal(
    navigation.isActiveRoute("/provider/services/new", "/provider/services"),
    true,
  );
});

test("legacy CSS is isolated and migrated CSS owns semantic Qivaya tokens", () => {
  function walk(dir) {
    return readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap(
      (entry) =>
        entry.isDirectory()
          ? walk(`${dir}/${entry.name}`)
          : entry.name.endsWith(".css")
            ? [`${dir}/${entry.name}`]
            : [],
    );
  }
  for (const file of walk("app")) {
    const content = read(file);
    const ast = postcss.parse(content);
    if (file.startsWith("app/ui/")) continue;
    if (!content.includes("@layer legacy")) {
      ast.walkDecls((decl) =>
        assert.equal(Boolean(decl.important), false, `${file}: ${decl.prop}`),
      );
      assert.match(
        content,
        /var\(--qv-/,
        `${file}: migrated CSS must use shared Qivaya tokens`,
      );
      assert.doesNotMatch(
        content,
        /#[0-9a-fA-F]{3,8}/,
        `${file}: migrated CSS contains a fixed color`,
      );
      continue;
    }
    ast.walkRules((rule) => {
      let parent = rule.parent;
      while (
        parent &&
        !(
          parent.type === "atrule" &&
          parent.name === "layer" &&
          parent.params === "legacy"
        )
      )
        parent = parent.parent;
      assert.ok(parent, `${file}: rule outside legacy layer`);
    });
  }
  const layout = read("app/layout.tsx");
  assert.match(layout, /<GlobalChrome\s*\/>/);
  assert.doesNotMatch(layout, /<MobileDock/);
  assert.match(read("app/ui/system.css"), /@container \(min-width: 32rem\)/);
  assert.match(
    read("app/ui/navigation.module.css"),
    /height: calc\(var\(--qv-dock-height\) \+ env\(safe-area-inset-bottom\)\)/,
  );
});

test("theme pairs provide readable normal-text contrast in light and dark", () => {
  const ast = postcss.parse(read("app/ui/tokens.css"));
  const light = {},
    dark = {};
  ast.walkRules((rule) =>
    rule.walkDecls((decl) => {
      if (/^#[a-f0-9]{6}$/i.test(decl.value))
        (rule.selector.includes('data-theme="dark"') ? dark : light)[
          decl.prop
        ] = decl.value;
    }),
  );
  function luminance(hex) {
    const values = hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
  }
  for (const palette of [light, { ...light, ...dark }]) {
    for (const [text, background] of [
      ["text", "surface"],
      ["text-soft", "surface"],
      ["text-faint", "surface-soft"],
      ["on-primary", "primary"],
      ["inverse-text", "inverse-surface"],
      ["inverse-muted", "inverse-raised"],
    ]) {
      const a = luminance(palette[`--qv-${text}`]),
        b = luminance(palette[`--qv-${background}`]);
      assert.ok(
        (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5,
        `${text}/${background}`,
      );
    }
  }
});

test("shared dialogs use native modality and do not collide with the legacy focus trap", () => {
  const modal = read("app/ui/ModalLayer.tsx");
  assert.match(modal, /dialog\.showModal\(\)/);
  assert.match(modal, /aria-labelledby/);
  assert.match(modal, /opener\?\.isConnected/);
  assert.match(
    read("app/components/AccessibilitySync.tsx"),
    /\[class\*="-layer"\]:not\(dialog\)/,
  );
  for (const file of [
    "app/provider/page.tsx",
    "app/provider/services/page.tsx",
    "app/admin/audit/page.tsx",
    "app/appointments/page.tsx",
  ])
    assert.match(read(file), /<ModalLayer/);
});

test("identity routes fail closed without crashing when Clerk is unavailable", () => {
  for (const file of [
    "app/sign-in/[[...sign-in]]/page.tsx",
    "app/sign-up/[[...sign-up]]/page.tsx",
  ]) {
    const source = read(file);
    assert.match(source, /NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY/);
    assert.match(source, /<RecoveryScreen/);
  }
});

test("mobile information has explicit labels and availability fields are not icon-only", () => {
  for (const file of [
    "app/provider/patients/page.tsx",
    "app/provider/services/page.tsx",
    "app/admin/audit/page.tsx",
  ])
    assert.match(read(file), /data-cell-label=/);
  assert.match(read("app/provider/services/page.tsx"), /<fieldset/);
  assert.match(read("app/provider/services/page.tsx"), /Remove window/);
  assert.match(read("app/ui/system.css"), /content: attr\(data-cell-label\)/);
});

test("shared page headings neutralize the legacy mobile header height", () => {
  const css = read("app/ui/workspace.module.css");
  assert.match(css, /\.pageHeading \{[^}]*height: auto;[^}]*min-height: 9rem;/);
  assert.match(css, /@media \(max-width: 40rem\) \{[\s\S]*?\.pageHeading \{[^}]*min-height: 0;/);
});

test("sidebar offsets exist only inside the desktop media range", () => {
  const ast = postcss.parse(read("app/ui/system.css"));
  let offsets = 0;
  ast.walkDecls("margin-inline-start", (decl) => {
    if (!decl.value.includes("--qv-sidebar-width")) return;
    assert.equal(decl.parent.parent.type, "atrule");
    assert.equal(decl.parent.parent.params, "(min-width: 58.751rem)");
    offsets++;
  });
  assert.equal(offsets, 1);
});

test("role palette aliases cannot leave a fixed light card in a dark workspace", () => {
  for (const file of [
    "app/admin-experience.css",
    "app/core-experience.css",
    "app/components/document-production-operations-workspace.module.css",
  ]) {
    const ast = postcss.parse(read(file));
    ast.walkDecls((decl) => {
      if (!["background", "background-color", "color"].includes(decl.prop))
        return;
      assert.doesNotMatch(
        decl.value,
        /var\(--(?:admin|ui|ops)-(?:card|surface|surface-soft|ink|muted)\)/,
        `${file}: unmigrated paint role`,
      );
    });
  }
  const ast = postcss.parse(
    read("app/components/document-production-operations-workspace.module.css"),
  );
  let panel;
  ast.walkRules((rule) => {
    if (rule.selector === ".panelHeader") panel = rule;
  });
  assert.ok(panel, "document operations panel header selector is present");
  assert.equal(
    panel.nodes.find((node) => node.prop === "background").value,
    "var(--qv-surface-soft)",
  );
});

test("queue and review role workspaces use global chrome and shared resilient surfaces", () => {
  const files = [
    "app/provider/reviews/page.tsx",
    "app/admin/reviews/page.tsx",
    "app/provider/queue/page.tsx",
    "app/admin/queue/page.tsx",
  ];
  for (const file of files) {
    const source = read(file);
    assert.match(source, /<Workspace>/, `${file}: shared workspace missing`);
    assert.match(
      source,
      /<PageHeading/,
      `${file}: shared page heading missing`,
    );
    assert.match(source, /<WorkspaceState/, `${file}: shared state missing`);
    assert.doesNotMatch(
      source,
      /<aside\b|<nav\b|className=\{styles\.(?:side|topbar|header)\}/,
      `${file}: duplicate route chrome remains`,
    );
    assert.doesNotMatch(
      source,
      /setLang/,
      `${file}: locale control must stay in global chrome`,
    );
  }

  const providerReviews = read(files[0]);
  const adminReviews = read(files[1]);
  const providerQueue = read(files[2]);
  const adminQueue = read(files[3]);
  assert.match(providerReviews, /action:\s*"appeal"/);
  assert.match(adminReviews, /action:\s*"run_rehearsal"/);
  for (const action of [
    "update_status",
    "refresh_estimate",
    "configure_location",
  ])
    assert.match(providerQueue, new RegExp(`"${action}"`));
  for (const label of ["Queue status", "Position", "Delay minutes"])
    assert.match(providerQueue, new RegExp(label));
  assert.match(adminQueue, /action:\s*"run_rehearsal"/);
});

test("pilot governance routes use one global admin operations workspace", () => {
  const routes = [
    "pilot-scope",
    "pilot-cohort",
    "pilot-enrollment",
    "pilot-invitations",
    "pilot-participation",
    "pilot-learning",
    "pilot-review",
    "pilot-launch",
    "pilot-command",
  ];
  const routeTitleSource = read("app/components/AccessibilitySync.tsx");

  for (const route of routes) {
    const file = `app/admin/${route}/page.tsx`;
    const source = read(file);
    assert.match(
      source,
      /<AdminOperationsWorkspace/,
      `${file}: shared admin operations workspace missing`,
    );
    assert.match(
      source,
      new RegExp(`/api/admin/${route}`),
      `${file}: endpoint changed`,
    );
    assert.match(
      source,
      /bodyClassName="lifecycle-workspace"/,
      `${file}: legacy content bridge missing`,
    );
    assert.doesNotMatch(
      source,
      /lifecycle-shell|lifecycle-side|lifecycle-main|provider-logo/,
      `${file}: duplicate route chrome remains`,
    );
    assert.doesNotMatch(
      source,
      /setLang/,
      `${file}: locale control must stay in global chrome`,
    );
    assert.match(
      routeTitleSource,
      new RegExp(`"/admin/${route}":`),
      `${file}: bilingual document-title registration missing`,
    );
  }
});

test("administrator lifecycle routes use one global operations workspace", () => {
  const routes = {
    "data-lifecycle-acceptance": "data-lifecycle-acceptance",
    "data-lifecycle": "data-lifecycle",
    "dependent-care": "dependent-care",
    "dependent-transition": "dependent-care",
    "navigator-governance": "navigator-governance",
    observability: "observability",
    "prescription-intelligence": "prescription-intelligence",
    "reminder-activation-readiness": "reminder-activation-readiness",
    "reminder-delivery-policy": "reminder-delivery-policy",
    "reminder-readiness": "reminder-readiness",
    "report-reader": "report-reader",
    "retention-automation": "retention-automation",
    "security-alerts": "security-alerts",
  };
  const routeTitleSource = read("app/components/AccessibilitySync.tsx");

  for (const [route, endpoint] of Object.entries(routes)) {
    const file = `app/admin/${route}/page.tsx`;
    const source = read(file);
    assert.match(
      source,
      /<AdminOperationsWorkspace/,
      `${file}: shared admin operations workspace missing`,
    );
    assert.match(
      source,
      new RegExp(`/api/admin/${endpoint}`),
      `${file}: endpoint changed`,
    );
    assert.match(
      source,
      /bodyClassName="lifecycle-workspace"/,
      `${file}: legacy content bridge missing`,
    );
    assert.doesNotMatch(
      source,
      /lifecycle-shell|lifecycle-side|lifecycle-main|provider-logo/,
      `${file}: duplicate route chrome remains`,
    );
    assert.doesNotMatch(
      source,
      /setLang/,
      `${file}: locale control must stay in global chrome`,
    );
    assert.equal(
      routeTitleSource.match(new RegExp(`"/admin/${route}":`, "g"))?.length,
      2,
      `${file}: English and Arabic document titles must both be registered`,
    );
  }
});

test("provider workforce governance uses one global Qivaya workspace shell", () => {
  const routes = {
    credentials: ["create", "preview", "submit"],
    "clinical-privileges": ["create", "submit"],
    "workforce-credentials": ["create", "preview", "submit"],
    "team-access": ["create", "submit", "review", "suspend", "rehearse"],
    "coverage-assignments": ["create", "submit", "approve", "return", "revoke"],
    "leave-planning": ["create", "preview", "submit", "review"],
    "schedule-rules": ["create", "preview", "submit", "review", "rehearse"],
    "organization-verification": ["create", "preview", "submit"],
  };

  for (const [route, actions] of Object.entries(routes)) {
    const file = `app/provider/${route}/page.tsx`;
    const source = read(file);
    assert.match(
      source,
      /<ProviderGovernanceWorkspace/,
      `${file}: shared provider shell missing`,
    );
    assert.match(
      source,
      new RegExp(`/api/provider/${route}`),
      `${file}: endpoint changed`,
    );
    assert.doesNotMatch(
      source,
      /styles\.(?:top|hero|boundary)|setLang/,
      `${file}: duplicate route chrome remains`,
    );
    for (const action of actions)
      assert.match(
        source,
        new RegExp(`action:\\s*"${action}"`),
        `${file}: ${action} action missing`,
      );
  }

  const shared = read("app/components/ProviderGovernanceWorkspace.tsx");
  assert.match(shared, /<Workspace>/);
  assert.match(shared, /<PageHeading/);
  assert.match(shared, /<InlineNote/);
  assert.match(shared, /data-ui-provider-governance/);
  assert.match(shared, /href="\/provider"/);
});

test("provider clinical journeys use one global Qivaya workspace shell", () => {
  const providerWorkspaceStyles = read("app/components/provider-governance-workspace.module.css");
  const routes = {
    "diagnostic-imaging": "diagnostic-imaging",
    laboratory: "laboratory",
    pharmacy: "pharmacy",
    insurance: "insurance",
    "care-plans": "care-plans",
    "encounter-continuity": "encounter-continuity",
    "virtual-care": "virtual-care",
    documents: "documents",
    "facility-profile": "facility-profile",
    messages: "messages",
    patients: "patients",
    "prescription-review": "prescription-review",
    referrals: "referrals",
    "report-review": "report-review",
    services: "setup",
    settings: "organizations/members",
    waitlist: "waitlist",
  };

  for (const [route, endpoint] of Object.entries(routes)) {
    const file = `app/provider/${route}/page.tsx`;
    const source = read(file);
    assert.match(
      source,
      /<ProviderClinicalWorkspace/,
      `${file}: shared provider clinical shell missing`,
    );
    assert.match(
      source,
      new RegExp(endpoint === "organizations/members" ? `/api/${endpoint}` : `/api/provider/${endpoint}`),
      `${file}: endpoint changed`,
    );
    assert.doesNotMatch(
      source,
      /qivaya-logo|<nav\b|setLang/,
      `${file}: duplicate route chrome remains`,
    );
  }

  const shared = read("app/components/ProviderClinicalWorkspace.tsx");
  assert.match(shared, /<Workspace>/);
  assert.match(shared, /<PageHeading/);
  assert.match(shared, /<InlineNote/);
  assert.match(shared, /data-ui-provider-clinical/);
  assert.match(shared, /href="\/provider"/);
  assert.match(providerWorkspaceStyles, /\[data-qv-heading\] > div:last-child/);
  assert.match(providerWorkspaceStyles, /position:\s*static/);
  assert.match(providerWorkspaceStyles, /grid-template-columns:\s*minmax\(0, 1fr\)/);
});
