export interface AdminPipelineQuery {
  status: string;
  offset: number;
}

export async function adminApi<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json() as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export function getImagePipeline(query: AdminPipelineQuery) {
  const params = new URLSearchParams({
    status: query.status,
    offset: String(query.offset),
    limit: "15",
  });
  return adminApi<{
    items: Array<Record<string, unknown>>;
    total: number;
    offset: number;
    limit: number;
    hasMore: boolean;
    counts: Record<string, number>;
    categories: Array<{ name: string; icon?: string }>;
    kidsThemes: Array<{ name: string; icon?: string; imageUrl?: string }>;
  }>(`/api/admin/image-pipeline?${params}`);
}

export function uploadAdminImage(formData: FormData) {
  return adminApi<{ url: string; thumb?: string; deleteUrl?: string }>("/api/admin/upload?type=service", {
    method: "POST",
    body: formData,
  });
}

export function createAdminService(payload: Record<string, unknown>) {
  return adminApi<{ service?: { _id: string } }>("/api/admin/services", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function createAdminCategory(name: string) {
  return adminApi<{ category: { name: string; icon?: string } }>("/api/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, icon: "🎉", description: `${name} celebration services`, isActive: true }),
  });
}

export function createAdminKidsTheme(name: string) {
  return adminApi<{ theme: { name: string; icon?: string } }>("/api/admin/kids-themes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, icon: "🎈", gender: "both", isActive: true }),
  });
}
