import stagingResources from "../config/staging-resources.json";

type StagingAuthInventory = {
  environment: string;
  productionProjectId: string;
  vercel: { projectId: string; teamId: string; origin: string | null };
  clerk: { instanceId: string | null; publishableKey: string | null };
};

type StagingAuthState =
  | { kind: "not-staging" }
  | { kind: "blocked" }
  | { kind: "ready"; origin: string };

// No request headers, network calls, secrets in output, or role grants. Both the
// proxy and server identity reader use this guard; proxy alone is not auth.
export function getStagingAuthState(
  env: Readonly<Record<string, string | undefined>>,
  inventory: StagingAuthInventory = stagingResources,
): StagingAuthState {
  const stagingProject = Boolean(inventory.vercel.projectId) &&
    env.VERCEL_PROJECT_ID === inventory.vercel.projectId;
  if (env.QIVAYA_ENVIRONMENT !== "staging" && !stagingProject) {
    return { kind: "not-staging" };
  }

  // A staging project's default Vercel target is still called "production".
  // Pin its project, team, recorded origin and development identity instance
  // instead of trusting that target label or a request-controlled Host header.
  const origin = inventory.vercel.origin;
  if (env.QIVAYA_ENVIRONMENT !== "staging" || inventory.environment !== "staging" ||
      !stagingProject || !inventory.vercel.teamId ||
      env.VERCEL_ORG_ID !== inventory.vercel.teamId ||
      inventory.vercel.projectId === inventory.productionProjectId ||
      !origin || env.REYATI_APP_URL !== origin ||
      !inventory.clerk.instanceId?.startsWith("ins_") ||
      !inventory.clerk.publishableKey?.startsWith("pk_test_") ||
      env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY !== inventory.clerk.publishableKey ||
      !env.CLERK_SECRET_KEY?.startsWith("sk_test_")) {
    return { kind: "blocked" };
  }

  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin ||
        !url.hostname.endsWith(".vercel.app") || !url.hostname.includes("staging")) {
      return { kind: "blocked" };
    }
  } catch {
    return { kind: "blocked" };
  }
  return { kind: "ready", origin };
}
