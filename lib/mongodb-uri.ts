const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    LOOPBACK_HOSTNAMES.has(normalized) ||
    /^127(?:\.\d{1,3}){3}$/.test(normalized)
  );
}

export function ensureMongoTls(uri: string): string {
  let parsedUri: URL;

  try {
    parsedUri = new URL(uri);
  } catch {
    throw new Error("MongoDB connection URI is invalid");
  }

  if (
    parsedUri.protocol !== "mongodb:" &&
    parsedUri.protocol !== "mongodb+srv:"
  ) {
    throw new Error("MongoDB connection URI must use mongodb:// or mongodb+srv://");
  }

  if (
    isLoopbackHostname(parsedUri.hostname) &&
    process.env.NODE_ENV !== "production"
  ) {
    return uri;
  }

  const legacySslOptions: string[] = [];
  for (const [option, value] of parsedUri.searchParams.entries()) {
    const normalizedOption = option.toLowerCase();
    if (
      ([
        "tlsinsecure",
        "sslinsecure",
        "tlsallowinvalidcertificates",
        "sslallowinvalidcertificates",
        "tlsallowinvalidhostnames",
        "sslallowinvalidhostnames",
      ].includes(normalizedOption) &&
        value.toLowerCase() === "true") ||
      (normalizedOption === "sslvalidate" && value.toLowerCase() === "false")
    ) {
      throw new Error("MongoDB TLS certificate validation cannot be disabled");
    }

    if (normalizedOption === "ssl") {
      legacySslOptions.push(option);
    }
  }

  for (const option of legacySslOptions) {
    parsedUri.searchParams.delete(option);
  }
  parsedUri.searchParams.set("tls", "true");
  return parsedUri.toString();
}
