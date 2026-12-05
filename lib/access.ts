import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "pe_access";

function secret(): string {
  return process.env.ACCESS_SECRET || "dev-only-secret";
}

export function validCodes(): string[] {
  return (process.env.ACCESS_CODES || "")
    .split(",")
    .map((c) => normalizeCode(c))
    .filter(Boolean);
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export function sign(code: string): string {
  const sig = createHmac("sha256", secret()).update(code).digest("base64url");
  return `${code}.${sig}`;
}

/** 쿠키 값이 우리가 서명한 것이고, 그 코드가 아직 목록에 있으면 코드를 돌려줍니다. */
export function verify(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const code = value.slice(0, dot);
  const expected = Buffer.from(sign(code));
  const got = Buffer.from(value);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  return validCodes().includes(code) ? code : null;
}
