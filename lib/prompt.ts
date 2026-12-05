export type KeyNumber = { value: string; unit: string; sentence: string };

/** 단답형으로 물을 수 있는 주요 개념 */
export type Concept = { question: string; answer: string };

/** 문제 유형: 단답형(1교시, 10점) / 서술형(2~4교시, 25점) */
export type QType = "short" | "essay";
export const QTYPES: Record<QType, { label: string; max: number }> = {
  short: { label: "단답형", max: 10 },
  essay: { label: "서술형", max: 25 },
};

export type GradeResult = {
  score: number;
  /** 만점. 예전 노트는 없음(=25) */
  max?: number;
  strengths: string[];
  improvements: string[];
  keyNumbers: KeyNumber[];
  concepts: Concept[];
  /** 사진에서 읽은 답안 내용 */
  transcript: string;
};

const CRITERIA: Record<QType, string> = {
  short: `이 문제는 1교시 단답형(용어 설명)입니다. 1페이지 안팎의 짧은 답안이 정상이니 분량이 적다고 감점하지 마세요.
채점 기준:
1. 정의를 정확하고 간결하게 썼는가
2. 핵심 키워드(특징, 원리, 종류, 기준값)를 빠짐없이 짚었는가
3. 도해·표로 한눈에 보이게 정리했는가
4. 수치·규격·법규가 정확한가`,
  essay: `이 문제는 2~4교시 서술형입니다.
채점 기준:
1. 문제 요구사항을 빠짐없이 다뤘는가 (정의, 원리, 특징, 대책 등)
2. 기준값·수치·규격·법규를 정확히 썼는가
3. 구성(서론-본론-결론)과 도해·표 활용
4. 실무 경험이나 개선 의견 같은 차별화 요소`,
};

export function buildPrompt(input: { field: string; question: string; answer?: string; photoCount?: number; qtype?: QType }): string {
  const field = input.field.trim() || "해당 종목";
  const qtype = input.qtype ?? "essay";
  const max = QTYPES[qtype].max;
  return `당신은 ${field} 기술사 시험 채점위원입니다. 아래 답안을 ${max}점 만점으로 채점하세요.

${CRITERIA[qtype]}

[문제]
${input.question.trim()}

[답안]
${input.photoCount ? `첨부한 사진 ${input.photoCount}장이 수험생이 손으로 쓴 답안입니다. 사진 순서대로 이어서 읽으세요. 도해·표도 채점에 반영하고, 알아볼 수 없는 글씨는 보완점에 적으세요.` : (input.answer ?? "").trim()}

출력:
- 점수(0~${max}점)와 한 줄 총평
- 강점 2~3개
- 보완점 2~3개 (빠진 수치·기준은 정확한 값과 함께)

마지막에 반드시 아래 형식의 JSON 블록을 출력하세요. 다른 설명 없이 \`\`\`json 으로 시작하세요.
\`\`\`json
{"score": 0, "transcript": "답안 내용을 글로 옮긴 것", "strengths": ["..."], "improvements": ["..."],
 "key_numbers": [{"value": "150", "unit": "mm", "sentence": "원주형 공시체는 지름 150mm를 표준으로 한다."}],
 "concepts": [{"question": "콘크리트 압축강도 시험의 표준 양생 방법은?", "answer": "수중양생"}]}
\`\`\`
key_numbers에는 이 문제에서 외워야 할 숫자를 모범 답안 문장과 함께 5~10개 넣으세요. value는 숫자만, sentence에는 value가 그대로 들어가야 합니다.
concepts에는 숫자가 아닌 주요 개념(용어, 정의, 원리, 방법, 분류)을 단답형 문제로 5~10개 넣으세요. answer는 한두 단어나 짧은 구절로, 시험 답안에 그대로 쓸 수 있는 표현으로 쓰세요.\n복잡한 수식(적분, 시그마, 루트, 분수가 겹친 식, 항이 3개 넘는 식, LaTeX)은 concepts에 넣지 마세요. 공식은 "물시멘트비 = W/C"처럼 한 줄로 쓰는 간단한 것만 넣으세요.\nconcepts의 answer는 휴대폰 키보드로 바로 칠 수 있게 한글, 영문 알파벳, 숫자와 = + - * / ( ) 기호만 쓰세요. 그리스 문자(σ, Δ, ε 등), 위첨자(²), 특수 단위 기호(℃, ㎡)는 쓰지 말고, 공식은 "응력 = P/A"처럼 알파벳으로 바꿔 쓰세요. 알파벳만으로 쓸 수 없는 공식은 concepts에서 빼세요.`;
}

/** LLM 답변 전체에서 마지막 JSON 블록을 찾아 채점 결과로 바꿉니다. 못 찾으면 null. */
export function parseResult(text: string, max = 25): GradeResult | null {
  const candidates: string[] = [];
  const fence = /```(?:json)?\s*([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = fence.exec(text))) candidates.push(m[1]);
  const lastBrace = text.lastIndexOf("{\"score\"");
  if (lastBrace >= 0) candidates.push(sliceBalanced(text, lastBrace));

  for (const raw of candidates.reverse()) {
    try {
      const obj = JSON.parse(raw.trim());
      if (typeof obj !== "object" || obj === null || !("score" in obj)) continue;
      const score = Number(obj.score);
      if (!Number.isFinite(score)) continue;
      const nums: KeyNumber[] = Array.isArray(obj.key_numbers)
        ? obj.key_numbers
            .map((k: Record<string, unknown>) => ({
              value: String(k?.value ?? "").trim(),
              unit: String(k?.unit ?? "").trim(),
              sentence: String(k?.sentence ?? "").trim(),
            }))
            .filter((k: KeyNumber) => k.value && k.sentence.includes(k.value))
        : [];
      return {
        score: Math.max(0, Math.min(max, score)),
        max,
        strengths: toStrings(obj.strengths),
        improvements: toStrings(obj.improvements),
        keyNumbers: nums,
        transcript: typeof obj.transcript === "string" ? obj.transcript : "",
        concepts: Array.isArray(obj.concepts)
          ? obj.concepts
              .map((c: Record<string, unknown>) => ({ question: String(c?.question ?? "").trim(), answer: String(c?.answer ?? "").trim() }))
              .filter((c: Concept) => c.question && c.answer && !isComplexFormula(c.answer) && !isHardToType(c.answer))
          : [],
      };
    } catch {
      // 다음 후보 시도
    }
  }
  return null;
}

function toStrings(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean) : [];
}

function sliceBalanced(text: string, start: number): string {
  let depth = 0;
  let inStr = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

/** 단답형에 넣기엔 복잡한 수식인지: 긴 답, LaTeX, 적분·시그마·루트, 연산 기호가 많은 식 */
export function isComplexFormula(answer: string): boolean {
  if (answer.length > 40) return true;
  if (/\\[a-z]+|[∫∑∏√∂]|\^[({]/i.test(answer)) return true;
  const ops = (answer.match(/[=+\-*/×÷^]/g) ?? []).length;
  return ops > 3;
}

/** 휴대폰 키보드로 치기 힘든 글자(그리스 문자, 위첨자, 특수 기호·단위)가 있는지. 한글·한자·영문·숫자·기본 기호만 허용 */
export function isHardToType(answer: string): boolean {
  return !/^[\x20-\x7E\uAC00-\uD7A3\u3131-\u318E\u4E00-\u9FFF·\s]*$/.test(answer);
}

/** 채점 결과를 보고 하는 추가 질문 프롬프트. 답안은 사진 대신 읽어 둔 transcript로 전달. */
export function buildFollowupPrompt(input: {
  field: string;
  question: string;
  result: GradeResult;
  history: { q: string; a: string }[];
  ask: string;
}): string {
  const field = input.field.trim() || "해당 종목";
  const r = input.result;
  const hist = input.history
    .slice(-4)
    .map((h) => `수험생: ${h.q}\n채점위원: ${h.a}`)
    .join("\n\n");
  return `당신은 ${field} 기술사 시험 채점위원입니다. 방금 아래 답안을 채점했고, 수험생이 추가로 질문합니다.

[문제]
${input.question.trim()}

[수험생 답안 (사진에서 읽은 내용)]
${r.transcript || "(읽은 내용 없음)"}

[채점 결과]
점수: ${r.score}/${r.max ?? 25}
잘한 점: ${r.strengths.join(" / ")}
보완점: ${r.improvements.join(" / ")}
${hist ? `\n[앞선 질문과 답변]\n${hist}\n` : ""}
[질문]
${input.ask.trim()}

답변 규칙:
- 한국어로, 휴대폰에서 읽기 좋게 짧은 문단이나 목록으로 답하세요. 마크다운 표, 굵은 글씨 기호(**), JSON은 쓰지 마세요.
- 법령 조항, 기준값, 수치는 확실할 때만 쓰고, 확실하지 않으면 "확인이 필요하다"고 분명히 말하세요. 없는 법령이나 수치를 지어내지 마세요.
- 기술사 답안에 바로 쓸 수 있는 표현이면 예시 문장을 함께 주세요.`;
}
