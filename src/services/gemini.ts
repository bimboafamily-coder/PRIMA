const API_KEY = import.meta.env.VITE_GEMINI_API_KEY?.trim() || "";
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

export const isGeminiConfigured = API_KEY.length > 0;

type GeminiMessage = {
  role: "user" | "model";
  parts: Array<{ text: string }>;
};

export async function askGemini(
  prompt: string,
  history: GeminiMessage[] = [],
): Promise<string> {
  if (!isGeminiConfigured) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const contents = [
    ...history,
    { role: "user" as const, parts: [{ text: prompt }] },
  ];

  const res = await fetch(`${API_URL}?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("[Gemini] API error:", err);
    throw new Error(`Gemini API error: ${res.status}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "No response from AI.";
}

export type { GeminiMessage };
