// In-process cache tracking which Gemini models are exhausted (quota 429)
// and for how long. TTL = 5 minutes per model per 429 hit.

const EXHAUSTION_TTL_MS = 5 * 60 * 1000; // 5 minutes

const exhaustedUntil = new Map<string, number>();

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
