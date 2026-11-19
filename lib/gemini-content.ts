export interface GeminiContent {
  title: string;
  description: string;
  features: string[];
}

interface GenerateGeminiContentOptions {
  imageUrl: string;
  categories: string[];
  kidsThemes: string[];
  current?: Partial<GeminiContent>;
  rewrite: boolean;
}

const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  "gemini-3.5-flash-lite",
];

function uniqueModels() {
  return [...new Set(CANDIDATE_MODELS)];
}

export async function generateGeminiContent({
  imageUrl,
  categories,
  kidsThemes,
  current,
  rewrite,
}: GenerateGeminiContentOptions): Promise<GeminiContent> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const imageResponse = await fetch(imageUrl, { signal: AbortSignal.timeout(15_000) });
  if (!imageResponse.ok) {
    throw new Error(`Could not download the image (${imageResponse.status})`);
  }

  const contentType = imageResponse.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    throw new Error("The selected URL is not an image");
  }
  const imageData = Buffer.from(await imageResponse.arrayBuffer()).toString("base64");
  const categoryContext = categories.length > 0 ? categories.join(", ") : "General celebration";
  const themeContext = kidsThemes.length > 0 ? kidsThemes.join(", ") : "No kids theme selected";
  const currentContext = current
    ? `Current copy to ${rewrite ? "rewrite" : "improve"}:
Title: ${current.title || ""}
Description: ${current.description || ""}
Features: ${(current.features || []).join(" | ")}`
    : "There is no existing copy. Write the first version.";

  const prompt = `You are Partyfly's event-decoration marketing copywriter.
Analyze the supplied decoration image and produce accurate, attractive service copy.
Selected categories: ${categoryContext}
Selected kids themes: ${themeContext}
${currentContext}

${rewrite ? "Rewrite the existing copy while keeping the image and selected categories/themes as the source of truth." : "Write complete new copy from the image and selected categories/themes."}
Do not invent a specific venue, price, availability, or unsupported product claim.
Return ONLY JSON with:
- title: a catchy title of at most 8 words
- description: a polished 2-3 sentence description
- features: 3 to 6 short, specific highlights`;

  const requestBody = JSON.stringify({
    contents: [{
      parts: [
        { inlineData: { mimeType: contentType, data: imageData } },
        { text: prompt },
      ],
    }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          description: { type: "STRING" },
          features: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["title", "description", "features"],
      },
    },
  });

  let lastError = "Gemini did not return content";
  for (const model of uniqueModels()) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
        signal: AbortSignal.timeout(30_000),
      }
    );

    if (response.status === 404 || response.status === 503) {
      lastError = `Gemini model ${model} is unavailable`;
      continue;
    }
    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Gemini request failed (${response.status}): ${details.slice(0, 300)}`);
    }

    const result = await response.json();
    const text = result?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();
    if (!text) {
      throw new Error("Gemini returned empty content");
    }

    let parsed: Partial<GeminiContent>;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("Gemini returned invalid JSON");
    }

    const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
    const description = typeof parsed.description === "string" ? parsed.description.trim() : "";
    const features = Array.isArray(parsed.features)
      ? parsed.features.filter((feature): feature is string => typeof feature === "string").map((feature) => feature.trim()).filter(Boolean)
      : [];
    if (!title || !description || features.length === 0) {
      throw new Error("Gemini returned incomplete content");
    }
    return { title, description, features };
  }

  throw new Error(lastError);
}
