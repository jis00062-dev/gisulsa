import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { codeId, codeStatus, resetDevices, setBlocked, tooManyAttempts } from "@/lib/access";
import { hasRedis } from "@/lib/redis";

function passwordOk(input: string): boolean {
  const want = process.env.ADMIN_PASSWORD;
  if (!want || want.length < 8) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(input), h(want));
}

// 판매자용: 코드의 기기 확인, 기기 초기화, 코드 차단/해제
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { password?: string; code?: string; action?: string } | null;
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (await tooManyAttempts(`admin:${ip}`)) return NextResponse.json({ error: "시도가 너무 많아요. 1시간 뒤에 다시 해 주세요." }, { status: 429 });
  if (!body || !passwordOk(String(body.password ?? ""))) {
    return NextResponse.json({ error: "관리자 비밀번호가 맞지 않아요. (Vercel에 ADMIN_PASSWORD를 8자 이상으로 넣었는지 확인)" }, { status: 401 });
  }
  if (!hasRedis()) return NextResponse.json({ error: "Upstash Redis가 연결되지 않아 기기 제한이 꺼져 있어요." }, { status: 503 });
  const id = codeId(String(body.code ?? ""));
  if (!id) return NextResponse.json({ error: "없는 코드예요." }, { status: 404 });
  try {
    if (body.action === "reset") await resetDevices(id);
    if (body.action === "block") await setBlocked(id, true);
    if (body.action === "unblock") await setBlocked(id, false);
    return NextResponse.json({ id, ...(await codeStatus(id)) });
  } catch (e) {
    return NextResponse.json({ error: `저장소 오류: ${(e as Error).message}` }, { status: 502 });
  }
}
