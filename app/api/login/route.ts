import { NextResponse } from "next/server";
import { claimDevice, codeId, codesConfigured, COOKIE_NAME, DEVICE_COOKIE, newDeviceId, sign} from "@/lib/access";

const YEAR = 60 * 60 * 24 * 365;

export async function POST(req: Request) {
  const form = await req.formData();
  const url = new URL(req.url);
  const back = (error: string) => NextResponse.redirect(new URL(`/login?error=${error}#start`, url), 303);

  if (!codesConfigured()) return back("config");
  if (form.get("agree_terms") !== "on" || form.get("agree_privacy") !== "on") return back("consent");
  // 코드는 45비트 서명이라 무작위로 맞힐 수 없어서 IP 기반 시도 제한은 두지 않음 (개인정보 최소화)

  const id = codeId(String(form.get("code") ?? ""));
  if (!id) return back("1");

  const cookieHeader = req.headers.get("cookie") ?? "";
  const existing = cookieHeader.match(new RegExp(`(?:^|;\\s*)${DEVICE_COOKIE}=([\\w-]{36})`))?.[1];
  const device = existing ?? newDeviceId();

  const claim = await claimDevice(id, device, `처음 사용 ${new Date().toISOString().slice(0, 10)}`);
  if (claim !== "ok") return back(claim);

  const secure = url.protocol === "https:";
  const res = NextResponse.redirect(new URL("/", url), 303);
  res.cookies.set(DEVICE_COOKIE, device, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 5 * YEAR });
  res.cookies.set(COOKIE_NAME, sign(id, device), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: YEAR });
  return res;
}
