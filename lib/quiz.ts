import type { KeyNumber } from "./prompt";

export type Segment = { kind: "text"; text: string } | { kind: "blank"; id: number; answer: string };

/**
 * 핵심 숫자 문장마다 숫자 자리를 빈칸으로 바꿉니다.
 * 같은 문장에 숫자가 여러 개면 모두 빈칸이 됩니다.
 */
export function makeQuiz(nums: KeyNumber[]): Segment[][] {
  const bySentence = new Map<string, string[]>();
  for (const n of nums) {
    const list = bySentence.get(n.sentence) ?? [];
    if (!list.includes(n.value)) list.push(n.value);
    bySentence.set(n.sentence, list);
  }
  let id = 0;
  const out: Segment[][] = [];
  for (const [sentence, values] of bySentence) {
    // 긴 숫자부터 찾아야 "150"이 "15"에 먹히지 않음
    const sorted = [...values].sort((a, b) => b.length - a.length);
    const pattern = new RegExp(sorted.map(escapeRe).map((v) => `(?<![0-9.])${v}(?![0-9])`).join("|"), "g");
    const segs: Segment[] = [];
    let last = 0;
    for (const m of sentence.matchAll(pattern)) {
      const at = m.index ?? 0;
      if (at > last) segs.push({ kind: "text", text: sentence.slice(last, at) });
      segs.push({ kind: "blank", id: id++, answer: m[0] });
      last = at + m[0].length;
    }
    if (last < sentence.length) segs.push({ kind: "text", text: sentence.slice(last) });
    if (segs.some((s) => s.kind === "blank")) out.push(segs);
  }
  return out;
}

export function isCorrect(input: string, answer: string): boolean {
  const norm = (s: string) => s.replace(/[\s,]/g, "").replace(/^\+/, "");
  return norm(input) === norm(answer);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 단답형 채점: 공백·문장부호·대소문자 무시, 괄호 속 보충 설명은 없어도 정답 */
export function isShortAnswerCorrect(input: string, answer: string): boolean {
  const norm = (x: string) => x.toLowerCase().replace(/[\s.,·・\-_/'"“”‘’()[\]{}]/g, "");
  const a = norm(input);
  if (!a) return false;
  const full = norm(answer);
  const core = norm(answer.replace(/\(.*?\)/g, ""));
  return a === full || a === core;
}
