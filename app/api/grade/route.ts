import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, deviceAllowed, verify } from "@/lib/access";
import { callApi, type Provider } from "@/lib/llm";
import { parseResult } from "@/lib/prompt";

// 구매자의 API 키를 받아 LLM에 전달만 하고 저장하지 않음.
// 로그인한 구매자만 쓸 수 있어 남이 프록시로 악용하지 못함.
export async function POST(req: Request) {
  const jar = await cookies();
  const session = verify(jar.get(COOKIE_NAME)?.value);
  if (!session || !(await deviceAllowed(session))) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as
    | { provider?: Provider; key?: string; model?: string; prompt?: string; images?: string[]; max?: number }
    | null;
  if (!body?.key || !body.prompt || !body.model || (body.provider !== "gemini" && body.provider !== "chatgpt")) {
    return NextResponse.json({ error: "요청 형식이 잘못됐어요." }, { status: 400 });
  }
  if (body.prompt.length > 30_000) {
    return NextResponse.json({ error: "답안이 너무 길어요." }, { status: 413 });
  }
  const images = Array.isArray(body.images) ? body.images.filter((x) => typeof x === "string") : [];
  if (images.length > 6) {
    return NextResponse.json({ error: "사진은 6장까지 올릴 수 있어요." }, { status: 413 });
  }
  try {
    const text = await callApi(body.provider, body.key, body.model, body.prompt, images);
    return NextResponse.json({ text, result: parseResult(text, body.max === 10 ? 10 : 25) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const status = /\b(401|403)\b|API_KEY_INVALID|invalid_api_key/.test(msg) ? 401 : 502;
    return NextResponse.json(
      { error: status === 401 ? "API 키가 맞지 않아요. 설정에서 키를 확인해 주세요." : "LLM 호출에 실패했어요.", detail: msg.slice(0, 500) },
      { status },
    );
  }
}
