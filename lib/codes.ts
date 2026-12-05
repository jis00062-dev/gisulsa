import { createHmac, timingSafeEqual } from "node:crypto";

// 판매 코드: 일련번호 + 서명. 서버는 CODE_SECRET만 있으면 목록 없이도 코드가 진짜인지 확인할 수 있어요.
// 모양: XXXX-XXXX-XXXX (헷갈리는 I, L, O, U는 빼고 0~9, A~Z 32글자)
const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const SERIAL_LEN = 3; // 32^3 = 32768개까지
const MAC_LEN = 9; // 45비트: 무작위로 맞힐 확률은 사실상 0

export const MAX_SERIAL = 32 ** SERIAL_LEN - 1;

function codeSecret(): string {
  return process.env.CODE_SECRET || "";
}

function b32(n: number, len: number): string {
  let s = "";
  for (let i = 0; i < len; i++) {
    s = ALPHA[n % 32] + s;
    n = Math.floor(n / 32);
  }
  return s;
}

function mac(serial: string, secret: string): string {
  const buf = createHmac("sha256", secret).update(`gisulsa:${serial}`).digest();
  let bits = 0;
  let val = 0;
  let out = "";
  for (const byte of buf) {
    val = (val << 8) | byte;
    bits += 8;
    while (bits >= 5 && out.length < MAC_LEN) {
      out += ALPHA[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
    if (out.length >= MAC_LEN) break;
    val &= (1 << bits) - 1;
  }
  return out;
}

/** 입력한 코드를 비교용으로 정리: 공백·하이픈 빼고 대문자, 헷갈리는 글자 보정 (O→0, I/L→1) */
export function compactCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}

export function formatCode(compact: string): string {
  return compact.match(/.{1,4}/g)?.join("-") ?? compact;
}

export function makeCode(serial: number, secret = codeSecret()): string {
  if (!secret) throw new Error("CODE_SECRET이 없어요.");
  if (serial < 1 || serial > MAX_SERIAL) throw new Error("일련번호 범위를 벗어났어요.");
  const s = b32(serial, SERIAL_LEN);
  return formatCode(s + mac(s, secret));
}

/** 서명이 맞는 판매 코드면 일련번호(예: "00A")를, 아니면 null */
export function checkSignedCode(input: string, secret = codeSecret()): string | null {
  if (!secret) return null;
  const c = compactCode(input);
  if (c.length !== SERIAL_LEN + MAC_LEN || ![...c].every((ch) => ALPHA.includes(ch))) return null;
  const serial = c.slice(0, SERIAL_LEN);
  const want = Buffer.from(mac(serial, secret));
  const got = Buffer.from(c.slice(SERIAL_LEN));
  return want.length === got.length && timingSafeEqual(want, got) ? serial : null;
}
