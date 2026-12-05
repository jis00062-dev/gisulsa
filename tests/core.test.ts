import { describe, expect, it } from "vitest";
import { buildPrompt, parseResult } from "../lib/prompt";
import { isCorrect, makeQuiz } from "../lib/quiz";

const reply = `점수: 19/25. 전반적으로 양호.
\`\`\`json
{"score": 19, "strengths": ["규격 정확"], "improvements": ["±2℃ 누락"],
 "key_numbers": [
  {"value": "150", "unit": "mm", "sentence": "원주형 공시체는 지름 150mm, 높이 300mm를 표준으로 한다."},
  {"value": "300", "unit": "mm", "sentence": "원주형 공시체는 지름 150mm, 높이 300mm를 표준으로 한다."},
  {"value": "28", "unit": "일", "sentence": "재령 28일 강도를 기준으로 한다."},
  {"value": "99", "unit": "", "sentence": "문장에 없는 숫자"}
 ]}
\`\`\``;

describe("parseResult", () => {
  it("reads the JSON block and drops numbers missing from their sentence", () => {
    const r = parseResult(reply)!;
    expect(r.score).toBe(19);
    expect(r.improvements).toEqual(["±2℃ 누락"]);
    expect(r.keyNumbers.map((k) => k.value)).toEqual(["150", "300", "28"]);
  });
  it("reads a bare JSON object without a fence", () => {
    expect(parseResult('결과 {"score": 30, "key_numbers": []} 끝')?.score).toBe(25);
  });
  it("returns null when there is no result", () => {
    expect(parseResult("잘 썼어요!")).toBeNull();
  });
});

describe("makeQuiz", () => {
  it("blanks every key number, grouping by sentence", () => {
    const q = makeQuiz(parseResult(reply)!.keyNumbers);
    expect(q).toHaveLength(2);
    const blanks = q[0].filter((s) => s.kind === "blank");
    expect(blanks.map((b) => (b.kind === "blank" ? b.answer : ""))).toEqual(["150", "300"]);
    expect(q[0][0]).toEqual({ kind: "text", text: "원주형 공시체는 지름 " });
  });
  it("does not blank a number inside a longer number", () => {
    const q = makeQuiz([{ value: "15", unit: "", sentence: "150과 15는 다르다" }]);
    expect(q[0].filter((s) => s.kind === "blank")).toHaveLength(1);
    expect(q[0][0]).toEqual({ kind: "text", text: "150과 " });
  });
});

describe("isCorrect", () => {
  it("ignores spaces and commas", () => {
    expect(isCorrect(" 1,000 ", "1000")).toBe(true);
    expect(isCorrect("20", "2")).toBe(false);
  });
});

describe("buildPrompt", () => {
  it("includes field, question and answer", () => {
    const p = buildPrompt({ field: "토목시공", question: "Q", answer: "A" });
    expect(p).toContain("토목시공 기술사");
    expect(p).toContain("[문제]\nQ");
    expect(p).toContain("key_numbers");
  });
});

describe("photo answers", () => {
  it("prompt tells the LLM to read the photos instead of typed text", () => {
    const p = buildPrompt({ field: "토목시공", question: "Q", photoCount: 2 });
    expect(p).toContain("첨부한 사진 2장");
    expect(p).toContain('"transcript"');
  });
  it("parseResult keeps the transcript", () => {
    const r = parseResult('```json\n{"score": 18, "transcript": "공시체 150mm", "key_numbers": []}\n```');
    expect(r?.transcript).toBe("공시체 150mm");
  });
});

import { scanGray, boxBlur } from "../lib/scan";

describe("scan filter", () => {
  it("whitens shaded paper and keeps ink dark", () => {
    // 200x200: left half lit paper (200), right half shadowed paper (100), one ink stroke (row 100) across
    const w = 200, h = 200;
    const g = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const paper = x < 100 ? 200 : 100;
      g[y * w + x] = y === 100 ? paper * 0.3 : paper;
    }
    const out = scanGray(g, w, h);
    const at = (x: number, y: number) => out[y * w + x];
    expect(at(30, 30)).toBeGreaterThan(230); // lit paper → white
    expect(at(170, 30)).toBeGreaterThan(230); // shadowed paper → white too
    expect(at(30, 100)).toBeLessThan(80); // ink stays dark
    expect(at(170, 100)).toBeLessThan(80);
  });
  it("box blur of a flat image is flat", () => {
    const b = boxBlur(new Float32Array(16).fill(50), 4, 4, 2);
    expect([...b].every((v) => Math.abs(v - 50) < 1e-6)).toBe(true);
  });
});

import { isShortAnswerCorrect } from "../lib/quiz";

describe("concepts", () => {
  it("parses concepts and drops empty ones", () => {
    const r = parseResult('```json\n{"score": 10, "key_numbers": [], "concepts": [{"question": "표준 양생은?", "answer": "수중양생"}, {"question": "", "answer": "x"}]}\n```');
    expect(r?.concepts).toEqual([{ question: "표준 양생은?", answer: "수중양생" }]);
  });
  it("old results without concepts parse to an empty list", () => {
    expect(parseResult('{"score": 10}')?.concepts).toEqual([]);
  });
  it("short answers ignore spacing, punctuation and bracketed notes", () => {
    expect(isShortAnswerCorrect("수중 양생", "수중양생")).toBe(true);
    expect(isShortAnswerCorrect("슬럼프 시험", "슬럼프시험(KS F 2402)")).toBe(true);
    expect(isShortAnswerCorrect("Slump", "slump")).toBe(true);
    expect(isShortAnswerCorrect("기중양생", "수중양생")).toBe(false);
    expect(isShortAnswerCorrect("", "수중양생")).toBe(false);
  });
});

import { isComplexFormula, isHardToType } from "../lib/prompt";

describe("simple formulas only", () => {
  it("keeps words and one-line formulas", () => {
    expect(isComplexFormula("수중양생")).toBe(false);
    expect(isComplexFormula("W/C")).toBe(false);
    expect(isComplexFormula("σ = P/A")).toBe(false);
  });
  it("drops complex formulas", () => {
    expect(isComplexFormula("\\frac{P}{A}")).toBe(true);
    expect(isComplexFormula("√(a²+b²)")).toBe(true);
    expect(isComplexFormula("M = w*l^2/8 + P*l/4 - R")).toBe(true);
    expect(isComplexFormula("∫ f(x) dx")).toBe(true);
  });
  it("drops answers that are hard to type on a phone", () => {
    expect(isHardToType("물시멘트비 = W/C")).toBe(false);
    expect(isHardToType("수중양생(표준양생)")).toBe(false);
    expect(isHardToType("σ = P/A")).toBe(true);
    expect(isHardToType("ΔL")).toBe(true);
    expect(isHardToType("a²")).toBe(true);
    expect(isHardToType("20℃")).toBe(true);
  });
  it("parseResult filters complex concept answers", () => {
    const r = parseResult('{"score": 10, "concepts": [{"question": "응력 공식?", "answer": "응력 = P/A"}, {"question": "x?", "answer": "M = w*l^2/8 + P*l/4 - R"}, {"question": "y?", "answer": "σ = P/A"}]}');
    expect(r?.concepts.map((c) => c.answer)).toEqual(["응력 = P/A"]);
  });
});

import { buildFollowupPrompt } from "../lib/prompt";

describe("follow-up prompt", () => {
  it("includes question, transcript, result, history and the new ask", () => {
    const p = buildFollowupPrompt({
      field: "토목시공",
      question: "콘크리트 양생",
      result: { score: 14, strengths: ["구성 좋음"], improvements: ["온도 기준 빠짐"], keyNumbers: [], concepts: [], transcript: "습윤양생 설명" },
      history: [{ q: "앞 질문", a: "앞 답변" }],
      ask: "온도 기준은?",
    });
    for (const s of ["토목시공", "콘크리트 양생", "습윤양생 설명", "14/25", "온도 기준 빠짐", "앞 질문", "온도 기준은?", "지어내지"]) expect(p).toContain(s);
  });
});


describe("question type", () => {
  it("short answer is graded out of 10", () => {
    const p = buildPrompt({ field: "", question: "q", photoCount: 1, qtype: "short" });
    expect(p).toContain("10점 만점");
    expect(p).toContain("단답형");
    expect(parseResult('{"score": 14}', 10)).toMatchObject({ score: 10, max: 10 });
  });
  it("essay stays 25", () => {
    expect(buildPrompt({ field: "", question: "q", photoCount: 1 })).toContain("25점 만점");
    expect(parseResult('{"score": 30}')).toMatchObject({ score: 25, max: 25 });
  });
});

import { checkSignedCode, compactCode, makeCode } from "../lib/codes";
import { sign, verify } from "../lib/access";

describe("access codes", () => {
  const S = "test-secret";
  it("round-trips and tolerates typing differences", () => {
    const c = makeCode(42, S);
    expect(c).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(checkSignedCode(c, S)).toBe("01A");
    expect(checkSignedCode(c.toLowerCase().replace(/-/g, " "), S)).toBe("01A");
    expect(compactCode("o1l-i")).toBe("0111");
  });
  it("rejects tampered codes and other secrets", () => {
    const c = makeCode(7, S);
    const last = c.at(-1) === "0" ? "1" : "0";
    expect(checkSignedCode(c.slice(0, -1) + last, S)).toBeNull();
    expect(checkSignedCode(c, "other")).toBeNull();
    expect(checkSignedCode("", S)).toBeNull();
    const codes = new Set(Array.from({ length: 1000 }, (_, i) => makeCode(i + 1, S)));
    expect(codes.size).toBe(1000);
  });
  it("session cookie binds code and device", () => {
    const v = sign("s:01A", "dev-1");
    expect(verify(v)).toEqual({ id: "s:01A", device: "dev-1" });
    expect(verify(v.replace("dev-1", "dev-2"))).toBeNull();
    expect(verify("ABC.xyz")).toBeNull();
  });
});

import { platform, shouldRemindBackup } from "../lib/onboarding";

describe("onboarding", () => {
  const D = 86_400_000;
  const now = 100 * D;
  it("reminds after 5 new notes or 7 days", () => {
    expect(shouldRemindBackup([], 0, 0, now)).toBe(false);
    expect(shouldRemindBackup([now - D], 0, 0, now)).toBe(false);
    expect(shouldRemindBackup([now - 8 * D], 0, 0, now)).toBe(true);
    expect(shouldRemindBackup([1, 2, 3, 4, 5].map((i) => now - i), now - D, 0, now)).toBe(true);
    expect(shouldRemindBackup([now - D], now - 10 * D, 0, now)).toBe(true);
    expect(shouldRemindBackup([now - 20 * D], now - 10 * D, 0, now)).toBe(false);
    expect(shouldRemindBackup([now - 8 * D], 0, now + D, now)).toBe(false);
  });
  it("detects platform", () => {
    expect(platform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari")).toBe("ios");
    expect(platform("Mozilla/5.0 (Linux; Android 15) Chrome")).toBe("android");
    expect(platform("Mozilla/5.0 (Windows NT 10.0) Chrome")).toBe("other");
  });
});

import { quizConcepts, quizCount, quizNumbers, shuffle, type Note } from "../lib/store";

describe("important (starred) review", () => {
  const note = {
    id: "n1",
    createdAt: "2026-12-05T00:00:00Z",
    field: "",
    question: "q",
    provider: "gemini",
    misses: {},
    result: {
      score: 17,
      max: 25,
      strengths: [],
      improvements: [],
      keyNumbers: [
        { value: "5", unit: "%", sentence: "세립분 5 % 이하" },
        { value: "4", unit: "배", sentence: "입경비 4 배 이상" },
      ],
      concepts: [
        { question: "필터재 역할 두 가지?", answer: "파이핑 방지, 배수" },
        { question: "흙 입자 유출 현상?", answer: "파이핑" },
      ],
    },
    excluded: [1],
    starred: [0, 1],
    starredConcepts: [1],
  } as unknown as Note;

  it("only starred, still drops excluded", () => {
    expect(quizNumbers(note, true).map((k) => k.value)).toEqual(["5"]);
    expect(quizConcepts(note, true).map((c) => c.i)).toEqual([1]);
    expect(quizCount(note, true)).toBe(2);
    expect(quizCount(note)).toBe(3);
  });

  it("shuffle keeps every item", () => {
    const a = [1, 2, 3, 4, 5];
    expect(shuffle(a).sort()).toEqual(a);
    expect(a).toEqual([1, 2, 3, 4, 5]);
  });
});
