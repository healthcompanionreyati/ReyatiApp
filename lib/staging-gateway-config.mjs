/** @param {unknown} value */
export function isStagingGatewayOrigin(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.origin === value && url.protocol === "https:" && url.port === "" &&
      /^qivaya-staging-d1\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname);
  } catch { return false; }
}

/**
 * Pure configuration check, used before any DB binding/REST fallback.
 * @param {Readonly<Record<string, string | undefined>>} env
 * @param {{environment: string, productionProjectId: string, productionDatabaseId: string,
 * vercel: {projectId: string, teamId: string}, cloudflare: {accountId: string,
 * databaseId: string, gatewayOrigin: string | null}}} inventory
 * @returns {{kind: 'not-staging'} | {kind: 'blocked'} | {kind: 'ready', origin: string, databaseId: string}}
 */
export function getStagingDatabaseState(env, inventory) {
  const marked = env.QIVAYA_ENVIRONMENT === "staging";
  const pinned = env.VERCEL_PROJECT_ID === inventory.vercel.projectId;
  const gatewayConfigured = Boolean(env.QIVAYA_STAGING_D1_URL || env.QIVAYA_STAGING_D1_TOKEN);
  if (!marked && !pinned && !gatewayConfigured) return { kind: "not-staging" };
  const cf = inventory.cloudflare;
  if (!marked || !pinned || inventory.environment !== "staging" ||
      inventory.vercel.projectId === inventory.productionProjectId ||
      !inventory.vercel.teamId || env.VERCEL_ORG_ID !== inventory.vercel.teamId ||
      !cf.accountId || env.CLOUDFLARE_ACCOUNT_ID !== cf.accountId ||
      !/^[a-f0-9-]{36}$/i.test(cf.databaseId) || !inventory.productionDatabaseId ||
      cf.databaseId === inventory.productionDatabaseId || env.CLOUDFLARE_D1_DATABASE_ID !== cf.databaseId ||
      !isStagingGatewayOrigin(cf.gatewayOrigin) || env.QIVAYA_STAGING_D1_URL !== cf.gatewayOrigin ||
      !/^[a-f0-9]{64}$/.test(env.QIVAYA_STAGING_D1_TOKEN ?? "") ||
      env.CLOUDFLARE_D1_API_TOKEN || env.CLOUDFLARE_API_TOKEN || env.CLOUDFLARE_API_KEY) {
    return { kind: "blocked" };
  }
  return { kind: "ready", origin: String(cf.gatewayOrigin), databaseId: cf.databaseId };
}
