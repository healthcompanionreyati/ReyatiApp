const fullSha = /^[a-f0-9]{40}$/i;

/**
 * Only full source SHAs are public release identities. Never echo malformed
 * configuration, accept a short prefix, or choose between conflicting sources.
 * @param {{ gitCommit?: string, suppliedCommit?: string, buildCommit?: string }} values
 */
export function resolveReleaseIdentity(values) {
  const candidates = [values.gitCommit, values.suppliedCommit, values.buildCommit]
    .filter(value => value !== undefined && value !== "");
  if (candidates.length === 0 || candidates.every(value => value === "local")) {
    return { release: "local", status: "local" };
  }
  if (candidates.some(value => value.length !== 40 || !fullSha.test(value)) ||
      new Set(candidates.map(value => value.toLowerCase())).size !== 1) {
    return { release: "unknown", status: "unavailable" };
  }
  return { release: candidates[0].toLowerCase(), status: "ok" };
}

/**
 * CLI builds receive QIVAYA_RELEASE_SHA from a checked, clean staging HEAD.
 * Git-linked builds use Vercel's native SHA. The resulting public SHA is baked
 * into Next's output; no runtime secret or persistent project variable needed.
 * @param {Record<string, string | undefined>} env
 */
export function getBuildRelease(env) {
  const identity = resolveReleaseIdentity({
    gitCommit: env.VERCEL_GIT_COMMIT_SHA,
    suppliedCommit: env.QIVAYA_RELEASE_SHA,
  });
  if (identity.status === "unavailable" ||
      (env.VERCEL === "1" && identity.status !== "ok")) {
    throw new Error("Release identity requires one consistent full source Git SHA.");
  }
  return identity.release;
}
