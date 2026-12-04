export function getSafeAdminRedirect(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(value, "https://admin-return.invalid");
  } catch {
    return null;
  }

  if (url.origin !== "https://admin-return.invalid") {
    return null;
  }

  const normalizedPath = url.pathname.replace(/\/+$/, "") || "/";
  if (
    (normalizedPath !== "/admin" && !normalizedPath.startsWith("/admin/")) ||
    normalizedPath === "/admin/login" ||
    normalizedPath === "/admin/unauthorized"
  ) {
    return null;
  }

  return `${url.pathname}${url.search}${url.hash}`;
}
