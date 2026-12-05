import { NextResponse } from "next/server";
import { claimDevice, codeId, codesConfigured, COOKIE_NAME, DEVICE_COOKIE, newDeviceId, sign, tooManyAttempts } from "@/lib/access";

const YEAR = 60 * 60 * 24 * 365;

/** 기기 정보 짧게: 판매자 관리 화면에서 어떤 기기인지 알아보는 용도 */
function deviceInfo(ua: string): string {
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "기타";
  const app = /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : /Firefox|FxiOS/.test(ua) ? "Firefox" : "브라우저";
  return `${os} ${app} · ${new Date().toISOString().slice(0, 10)}`;
}

export async function POST(req: Request) {
  const form = await req.formData();
  const url = new URL(req.url);
  const back = (error: string) => NextResponse.redirect(new URL(`/login?error=${error}#start`, url), 303);

  if (!codesConfigured()) return back("config");
  if (form.get("agree_terms") !== "on" || form.get("agree_privacy") !== "on") return back("consent");
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (await tooManyAttempts(ip)) return back("rate");

  const id = codeId(String(form.get("code") ?? ""));
  if (!id) return back("1");

  const cookieHeader = req.headers.get("cookie") ?? "";
  const existing = cookieHeader.match(new RegExp(`(?:^|;\\s*)${DEVICE_COOKIE}=([\\w-]{36})`))?.[1];
  const device = existing ?? newDeviceId();

  const claim = await claimDevice(id, device, deviceInfo(req.headers.get("user-agent") ?? ""));
  if (claim !== "ok") return back(claim);

  const secure = url.protocol === "https:";
  const res = NextResponse.redirect(new URL("/", url), 303);
  res.cookies.set(DEVICE_COOKIE, device, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 5 * YEAR });
  res.cookies.set(COOKIE_NAME, sign(id, device), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: YEAR });
  return res;
}
