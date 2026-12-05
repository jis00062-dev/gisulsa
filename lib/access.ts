import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { checkSignedCode } from "./codes";
import { hasRedis, redis } from "./redis";

export const COOKIE_NAME = "pe_access";
export const DEVICE_COOKIE = "pe_dev";

function secret(): string {
  return process.env.ACCESS_SECRET || "dev-only-secret";
}

/** 코드 하나에 붙일 수 있는 기기 수 (기본 2) */
export function maxDevices(): number {
  const n = Number(process.env.MAX_DEVICES);
  return Number.isInteger(n) && n > 0 ? n : 2;
}

/** 예전 방식: ACCESS_CODES에 직접 적은 코드 */
export function validCodes(): string[] {
  return (process.env.ACCESS_CODES || "")
    .split(",")
    .map((c) => normalizeCode(c))
    .filter(Boolean);
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

/** 판매할 코드가 서버에 하나라도 설정돼 있는지 */
export function codesConfigured(): boolean {
  return !!process.env.CODE_SECRET || validCodes().length > 0;
}

/** 입력한 코드를 코드 id로: 서명 코드는 "s:일련번호", 목록 코드는 "c:코드". 틀리면 null */
export function codeId(input: string): string | null {
  const serial = checkSignedCode(input);
  if (serial) return `s:${serial}`;
  const c = normalizeCode(input);
  return c && validCodes().includes(c) ? `c:${c}` : null;
}

export function newDeviceId(): string {
  return randomUUID();
}

function mac(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function sign(id: string, device: string): string {
  const payload = `${id}~${device}`;
  return `${payload}.${mac(payload)}`;
}

export type Session = { id: string; device: string };

/** 쿠키가 우리가 서명한 것이면 코드 id와 기기 id를 돌려줌 (목록 코드는 아직 목록에 있을 때만) */
export function verify(value: string | undefined): Session | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const payload = value.slice(0, dot);
  const want = Buffer.from(mac(payload));
  const got = Buffer.from(value.slice(dot + 1));
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const sep = payload.lastIndexOf("~");
  if (sep < 0) return null;
  const id = payload.slice(0, sep);
  const device = payload.slice(sep + 1);
  if (id.startsWith("c:") && !validCodes().includes(id.slice(2))) return null;
  if (!id.startsWith("s:") && !id.startsWith("c:")) return null;
  return { id, device };
}

const devKey = (id: string) => `dev:${id}`;
const infoKey = (id: string) => `devinfo:${id}`;
const BLOCKED = "blocked";

export type Claim = "ok" | "full" | "blocked";

/** 로그인할 때: 이 기기를 코드에 붙임. 이미 붙은 기기면 통과, 자리가 없으면 full. Redis가 없으면 제한 없이 통과. */
export async function claimDevice(id: string, device: string, info: string): Promise<Claim> {
  if (!hasRedis()) return "ok";
  try {
    const [blocked, member, count] = await redis(["SISMEMBER", BLOCKED, id], ["SISMEMBER", devKey(id), device], ["SCARD", devKey(id)]);
    if (blocked === 1) return "blocked";
    if (member === 1) return "ok";
    if (Number(count) >= maxDevices()) return "full";
    await redis(["SADD", devKey(id), device], ["HSET", infoKey(id), device, info]);
    return "ok";
  } catch (e) {
    console.error("claimDevice", e);
    return "ok"; // 저장소 장애 때는 구매자를 막지 않음
  }
}

/** 페이지·채점 때: 판매자가 초기화했거나 차단한 기기면 false */
export async function deviceAllowed(s: Session): Promise<boolean> {
  if (!hasRedis()) return true;
  try {
    const [blocked, member] = await redis(["SISMEMBER", BLOCKED, s.id], ["SISMEMBER", devKey(s.id), s.device]);
    return blocked !== 1 && member === 1;
  } catch (e) {
    console.error("deviceAllowed", e);
    return true;
  }
}

/** 시도 제한: 이름(key)별로 1시간에 30번. IP 같은 개인정보는 쓰지 않음 */
export async function tooManyAttempts(name: string): Promise<boolean> {
  if (!hasRedis()) return false;
  try {
    const key = `rl:${name}:${Math.floor(Date.now() / 3_600_000)}`;
    const [n] = await redis(["INCR", key], ["EXPIRE", key, 3600]);
    return Number(n) > 30;
  } catch {
    return false;
  }
}

// 판매자 관리용
export async function codeStatus(id: string) {
  const [devices, info, blocked] = await redis(["SMEMBERS", devKey(id)], ["HGETALL", infoKey(id)], ["SISMEMBER", BLOCKED, id]);
  const map: Record<string, string> = {};
  const arr = (info as string[]) ?? [];
  for (let i = 0; i + 1 < arr.length; i += 2) map[arr[i]] = arr[i + 1];
  return {
    devices: ((devices as string[]) ?? []).map((d) => ({ id: d.slice(0, 8), info: map[d] ?? "" })),
    blocked: blocked === 1,
    max: maxDevices(),
  };
}

export async function resetDevices(id: string) {
  await redis(["DEL", devKey(id)], ["DEL", infoKey(id)]);
}

export async function setBlocked(id: string, on: boolean) {
  await redis([on ? "SADD" : "SREM", BLOCKED, id]);
}
