import { NextResponse } from "next/server";
import { COOKIE_NAME, normalizeCode, sign, validCodes } from "@/lib/access";

export async function POST(req: Request) {
  const form = await req.formData();
  const code = normalizeCode(String(form.get("code") ?? ""));
  const url = new URL(req.url);
  if (!code || !validCodes().includes(code)) {
    return NextResponse.redirect(new URL("/login?error=1", url), 303);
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
