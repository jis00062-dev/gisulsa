import { NextResponse } from "next/server";
import { COOKIE_NAME, normalizeCode, sign, validCodes } from "@/lib/access";

export async function POST(req: Request) {
  const form = await req.formData();
  const code = normalizeCode(String(form.get("code") ?? ""));
  const url = new URL(req.url);
  const codes = validCodes();
  if (codes.length === 0) {
    // 서버에 ACCESS_CODES가 없음: Vercel 환경 변수 누락이거나 추가 후 재배포 안 함
    return NextResponse.redirect(new URL("/login?error=config#start", url), 303);
  }
  if (!code || !codes.includes(code)) {
    return NextResponse.redirect(new URL("/login?error=1#start", url), 303);
  }
  const res = NextResponse.redirect(new URL("/", url), 303);
  res.cookies.set(COOKIE_NAME, sign(code), {
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
