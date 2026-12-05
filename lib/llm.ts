export type Provider = "chatgpt" | "gemini";

export const PROVIDERS: Record<Provider, { label: string; keyUrl: string; keyHelp: string }> = {
  gemini: {
    label: "Gemini",
    keyUrl: "https://aistudio.google.com/apikey",
    keyHelp: "Google 계정으로 로그인 → Create API key → 복사. 무료 한도 안에서는 비용이 없어요.",
  },
  chatgpt: {
    label: "ChatGPT",
    keyUrl: "https://platform.openai.com/api-keys",
    keyHelp: "OpenAI 플랫폼 로그인 → 결제수단 등록 → Create new secret key → 복사. 쓴 만큼 요금이 나가요.",
  },
};

// API 모델은 설정에서 바꿀 수 있음. 기본값은 2026-12 기준 저렴한 텍스트 모델.
export const DEFAULT_MODELS: Record<Provider, string> = {
  chatgpt: "gpt-6-luna",
  gemini: "gemini-flash-latest",
};

/** 서버의 /api/grade 에서만 호출. 키는 요청마다 전달받고 저장하지 않음. */
/** images: "data:image/jpeg;base64,..." 형식. 필기 답안 사진. */
export async function callApi(provider: Provider, key: string, model: string, prompt: string, images: string[] = []): Promise<string> {
  const parsed = images.map(splitDataUrl);
  if (provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [...parsed.map((im) => ({ inline_data: { mime_type: im.mime, data: im.data } })), { text: prompt }],
            },
          ],
        }),
      },
    );
    if (!res.ok) throw new Error(`Gemini 오류 ${res.status}: ${await res.text()}`);
    const data = await res.json();
    return (data.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  }
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "user",
          content: [
            ...images.map((url) => ({ type: "input_image", image_url: url })),
            { type: "input_text", text: prompt },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI 오류 ${res.status}: ${await res.text()}`);
  const data = await res.json();
  if (typeof data.output_text === "string") return data.output_text;
  return (data.output ?? [])
    .flatMap((o: { content?: { text?: string }[] }) => o.content ?? [])
    .map((c: { text?: string }) => c.text ?? "")
    .join("");
}

function splitDataUrl(url: string): { mime: string; data: string } {
  const m = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(url);
  if (!m) throw new Error("사진 형식이 잘못됐어요.");
  return { mime: m[1], data: m[2] };
}
