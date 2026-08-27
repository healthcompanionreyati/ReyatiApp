// Shared, credential-safe input contracts for release checks.
export function normalizeVerificationOrigin(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error("Verification origin is invalid"); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new Error("Verification requires HTTPS except on loopback HTTP");
  }
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Verification origin must not contain credentials, a path, query, or fragment");
  }
  return url.origin;
}

export function releaseMatches(actual, expected) {
  const sha = /^[a-f0-9]{7,40}$/i;
  return typeof actual === "string" && typeof expected === "string" &&
    sha.test(actual) && sha.test(expected) && actual.toLowerCase().startsWith(expected.toLowerCase());
}

export async function readVerificationBody(response, maxBytes = 4 * 1024 * 1024) {
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel();
    throw new Error("response_too_large");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error("response_too_large");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}
