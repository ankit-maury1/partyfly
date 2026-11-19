// Lightweight UA parser — no npm deps needed
// Returns: { browser, os, deviceModel }

export function parseUserAgent(ua: string): {
  browser: string;
  os: string;
  deviceModel: string;
} {
  if (!ua) return { browser: "Unknown", os: "Unknown", deviceModel: "Unknown" };

  // OS detection
  let os = "Unknown";
  if (/Windows NT 10/.test(ua)) os = "Windows 10";
  else if (/Windows NT 11/.test(ua)) os = "Windows 11";
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/Android/.test(ua)) {
    const m = ua.match(/Android\s([\d.]+)/);
    os = m ? `Android ${m[1]}` : "Android";
  } else if (/iPhone OS/.test(ua)) {
    const m = ua.match(/iPhone OS ([\d_]+)/);
    os = m ? `iOS ${m[1].replace(/_/g, ".")}` : "iOS";
  } else if (/iPad/.test(ua)) os = "iPadOS";
  else if (/Macintosh/.test(ua)) os = "macOS";
  else if (/Linux/.test(ua)) os = "Linux";

  // Browser detection
  let browser = "Unknown";
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/Chrome\//.test(ua) && !/Chromium/.test(ua)) browser = "Chrome";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = "Safari";
  else if (/MSIE|Trident/.test(ua)) browser = "IE";

  // Device model (mobile only)
  let deviceModel = "Desktop";
  if (/Mobile|Android|iPhone|iPad/.test(ua)) {
    // Try to extract Android device
    const androidDevice = ua.match(/;\s*([^;)]+)\s+Build\//);
    if (androidDevice) deviceModel = androidDevice[1].trim();
    else if (/iPhone/.test(ua)) deviceModel = "iPhone";
    else if (/iPad/.test(ua)) deviceModel = "iPad";
    else deviceModel = "Mobile";
  }

  return { browser, os, deviceModel };
}
