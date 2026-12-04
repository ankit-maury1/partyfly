import { withTimeout } from "@/lib/with-timeout";

const ADMIN_API_TIMEOUT_MS = 20_000;

export interface AdminPipelineQuery {
  status: string;
  offset: number;
  search?: string;
}

export interface CategoryOption {
  _id?: string;
  name: string;
  slug: string;
  shortId?: string;
  icon?: string;
  imageUrl?: string;
  description?: string;
  isActive?: boolean;
}

export interface KidsThemeOption {
  _id?: string;
  name: string;
  slug: string;
  shortId?: string;
  icon?: string;
  imageUrl?: string;
  gender?: "boy" | "girl" | "both";
  isActive?: boolean;
}

export async function adminApi<T>(url: string, init?: RequestInit, signal?: AbortSignal): Promise<T> {
  const requestSignal = signal ?? init?.signal;

  return withTimeout(async (timeoutSignal) => {
    const controller = new AbortController();
    const abortRequest = () => controller.abort();
    timeoutSignal.addEventListener("abort", abortRequest, { once: true });
    requestSignal?.addEventListener("abort", abortRequest, { once: true });

    if (timeoutSignal.aborted || requestSignal?.aborted) {
      controller.abort();
    }

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      const rawBody = await response.text();
      let data: (T & { error?: string }) | null = null;

      try {
        data = rawBody ? (JSON.parse(rawBody) as T & { error?: string }) : null;
      } catch {
        if (!response.ok) {
          throw new Error(
            `Request failed (${response.status}). The server returned an invalid response.`
          );
        }
        throw new Error("The server returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(data?.error || `Request failed (${response.status})`);
      }

      if (!data) {
        throw new Error("The server returned an empty response.");
      }

      return data;
    } finally {
      timeoutSignal.removeEventListener("abort", abortRequest);
      requestSignal?.removeEventListener("abort", abortRequest);
    }
  }, ADMIN_API_TIMEOUT_MS);
}

// ── Categories & Themes Service Calls ────────────────────────────────────────

export function getAdminCategories() {
  return adminApi<{ categories: CategoryOption[] }>("/api/admin/categories");
}

export function getAdminKidsThemes() {
  return adminApi<{ themes: KidsThemeOption[] }>("/api/admin/kids-themes");
}

export function createAdminCategory(name: string) {
  return adminApi<{ category: CategoryOption }>("/api/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, icon: "🎉", description: `${name} celebration services`, isActive: true }),
  });
}

export function createAdminKidsTheme(name: string) {
  return adminApi<{ theme: KidsThemeOption }>("/api/admin/kids-themes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, icon: "🎈", gender: "both", isActive: true }),
  });
}

// ── Services Service Calls ───────────────────────────────────────────────────

export function getAdminServices(params?: URLSearchParams | string) {
  const queryStr = params ? `?${params.toString()}` : "";
  return adminApi<{
    services: any[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>(`/api/admin/services${queryStr}`);
}

export function createAdminService(payload: Record<string, unknown>) {
  return adminApi<{ service?: { _id: string } }>("/api/admin/services", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function updateAdminService(id: string, payload: Record<string, unknown>) {
  return adminApi<{ service?: any }>(`/api/admin/services/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function deleteAdminService(id: string) {
  return adminApi<{ success: boolean }>(`/api/admin/services/${id}`, {
    method: "DELETE",
  });
}

export function cleanupCategoriesAndThemes() {
  return adminApi<{
    success: boolean;
    cleanedCatsCount: number;
    cleanedThemesCount: number;
    updatedServicesCount: number;
    message: string;
  }>("/api/admin/services/cleanup-categories", {
    method: "POST",
  });
}

// ── Image Pipeline Service Calls ─────────────────────────────────────────────

export function getImagePipeline(query: AdminPipelineQuery, signal?: AbortSignal) {
  const params = new URLSearchParams({
    status: query.status,
    offset: String(query.offset),
    limit: "15",
  });
  if (query.search) {
    params.set("search", query.search);
  }
  return adminApi<{
    items: Array<Record<string, unknown>>;
    total: number;
    offset: number;
    limit: number;
    hasMore: boolean;
    counts: Record<string, number>;
    categories: Array<{ name: string; icon?: string }>;
    kidsThemes: Array<{ name: string; icon?: string; imageUrl?: string }>;
  }>(`/api/admin/image-pipeline?${params}`, undefined, signal);
}

export function createImagePipelineItem(payload: Record<string, unknown>) {
  return adminApi<{ success: boolean; item?: Record<string, unknown> }>("/api/admin/image-pipeline", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function updateImagePipelineItem(payload: {
  id?: string;
  fileName?: string;
  status?: string;
  gemini?: { title?: string; description?: string; features?: string[] };
  categories?: string[];
  kidsThemes?: string[];
  priceActual?: string | number;
  priceDiscounted?: string | number;
  location?: string;
  duration?: string;
  serviceId?: string;
}) {
  return adminApi<{ success: boolean; item?: Record<string, unknown> }>("/api/admin/image-pipeline", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function deleteImagePipelineItem(params: { id?: string; fileName?: string }) {
  const query = new URLSearchParams();
  if (params.id) query.set("id", params.id);
  if (params.fileName) query.set("fileName", params.fileName);
  return adminApi<{ success: boolean; deletedCount: number }>(`/api/admin/image-pipeline?${query}`, {
    method: "DELETE",
  });
}

export function bulkDeleteImagePipelineItems(ids: string[]) {
  return adminApi<{ success: boolean; deletedCount: number }>(
    `/api/admin/image-pipeline?ids=${encodeURIComponent(ids.join(","))}`,
    {
      method: "DELETE",
    }
  );
}

export function rejectImagePipelineItem(fileName: string) {
  return updateImagePipelineItem({
    fileName,
    status: "REJECTED",
  });
}

export function uploadAdminImage(formData: FormData) {
  return adminApi<{ url: string; thumb?: string; deleteUrl?: string }>("/api/admin/upload?type=service", {
    method: "POST",
    body: formData,
  });
}
