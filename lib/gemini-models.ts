import {
  isModelExhausted,
  markModelExhausted,
} from "./model-exhaustion-cache";

const SEQUENCED_MODEL_PATTERN = /^GEMINI_MODEL_(\d+)$/;
const SAFE_MODEL_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/;

export function getGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it to .env.local or the deployment environment."
    );
  }
  return apiKey;
}

export function getConfiguredGeminiModels(): string[] {
  const sequencedModels = Object.entries(process.env)
    .map(([key, value]) => {
      const match = key.match(SEQUENCED_MODEL_PATTERN);
      if (!match) return null;
      return {
        sequence: Number(match[1]),
        model: value?.trim(),
      };
    })
    .filter(
      (
        entry
      ): entry is { sequence: number; model: string } =>
        Boolean(entry?.model)
    )
    .sort((a, b) => a.sequence - b.sequence)
    .map(({ model }) => model);

  const legacyModel = process.env.GEMINI_MODEL?.trim();
  const configured = legacyModel
    ? [...sequencedModels, legacyModel]
    : sequencedModels;

  const validModels: string[] = [];
  for (const model of [...new Set(configured)]) {
    if (!SAFE_MODEL_ID_PATTERN.test(model)) {
      console.warn(`[gemini] Ignoring invalid model ID: ${model}`);
      continue;
    }
    validModels.push(model);
  }

  return validModels;
}

export function getAvailableGeminiModels(): string[] {
  return getConfiguredGeminiModels().filter((model) => {
    if (isModelExhausted(model)) {
      console.info(`[gemini] Skipping temporarily unavailable model: ${model}`);
      return false;
    }
    return true;
  });
}

export function cooldownGeminiModel(model: string, reason: string): void {
  markModelExhausted(model);
  console.warn(`[gemini] ${model} cooled down for 5 minutes: ${reason}`);
}
