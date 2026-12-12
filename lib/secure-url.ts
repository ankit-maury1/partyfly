const DEFAULT_SITE_URL = "https://partyfly.in";

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized === "[::1]" ||
    /^127(?:\.\d{1,3}){3}$/.test(normalized)
  );
}

export function resolveSecureBaseUrl(
  value: string | undefined,
  variableName: string
): string {
  const rawUrl = value || DEFAULT_SITE_URL;
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(`${variableName} must be a valid HTTPS URL`);
  }

  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== "/" && url.pathname !== "")
  ) {
    throw new Error(`${variableName} must contain only an origin`);
  }

  const isLocalDevelopmentUrl =
    process.env.NODE_ENV !== "production" &&
    url.protocol === "http:" &&
    isLoopbackHostname(url.hostname);

  if (url.protocol !== "https:" && !isLocalDevelopmentUrl) {
    throw new Error(`${variableName} must use HTTPS`);
  }

  return url.origin;
}
