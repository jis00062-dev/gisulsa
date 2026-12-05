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
