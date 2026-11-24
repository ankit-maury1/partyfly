// In-process cache tracking Gemini models that are exhausted or temporarily
// unavailable. TTL: 5 minutes per model after a failure or timeout.

const EXHAUSTION_TTL_MS = 5 * 60 * 1000; // 5 minutes

const exhaustedUntil = new Map<string, number>();
const dailyRequestCounts = new Map<string, { day: string; count: number }>();

export function markModelExhausted(model: string): void {
  const until = Date.now() + EXHAUSTION_TTL_MS;
  exhaustedUntil.set(model, until);
  const mins = Math.round(EXHAUSTION_TTL_MS / 60000);
  console.warn(`[model-cache] ${model} marked exhausted for ~${mins} min`);
}

export function isModelExhausted(model: string): boolean {
  const until = exhaustedUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    exhaustedUntil.delete(model);
    return false;
  }
  return true;
}

export function getRemainingCooldown(model: string): number {
  const until = exhaustedUntil.get(model);
  if (!until) return 0;
  return Math.max(0, until - Date.now());
}

export function getExhaustedModels(): string[] {
  const now = Date.now();
  const result: string[] = [];
  for (const [model, until] of exhaustedUntil) {
    if (until > now) result.push(model);
    else exhaustedUntil.delete(model);
  }
  return result;
}

export function recordModelRequest(model: string): void {
  const day = new Date().toISOString().slice(0, 10);
  const current = dailyRequestCounts.get(model);
  if (!current || current.day !== day) {
    dailyRequestCounts.set(model, { day, count: 1 });
    return;
  }
  current.count += 1;
}

export function getModelRequestsToday(model: string): number {
  const current = dailyRequestCounts.get(model);
  const day = new Date().toISOString().slice(0, 10);
  return current?.day === day ? current.count : 0;
}
