"use client";

import { useState } from "react";
import type { GradeResult } from "@/lib/prompt";

// 기술사 합격 기준(평균 60점)을 25점 만점으로 환산하면 15점.
export function grade(score: number): { label: string; tone: "good" | "ok" | "low" } {
  if (score >= 18) return { label: "우수", tone: "good" };
  if (score >= 15) return { label: "합격권", tone: "ok" };
  return { label: "보완 필요", tone: "low" };
}

function Gauge({ score }: { score: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, score / 25));
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`25점 만점에 ${score}점`}>
      <circle cx="56" cy="56" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
      <circle
        cx="56"
        cy="56"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${c * ratio} ${c}`}
        transform="rotate(-90 56 56)"
      />
      <text x="56" y="56" textAnchor="middle" dominantBaseline="central" fontSize="30" fontWeight="700" fill="var(--ink)">
        {score}
      </text>
      <text x="56" y="82" textAnchor="middle" fontSize="12" fill="var(--sub)">
        / 25
      </text>
    </svg>
  );
}

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5 9-11" />
  </svg>
);
const Up = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);

export const DISCLAIMER =
  "이 결과는 사용자가 연결한 AI(Gemini·ChatGPT)가 일반적인 답안 작성 기준으로 매긴 참고용 점수입니다. 한국산업인력공단의 공식 채점 기준이나 실제 시험 점수·합격 여부와 관련이 없으며, AI는 사실과 다른 내용을 말할 수 있으니 수치와 기준은 반드시 교재·법규로 확인하세요.";

type Props = {
  result: GradeResult;
  /** 채점한 AI 이름 (예: Gemini) */
  by?: string;
  /** 빈칸 복습에서 뺀 숫자 위치 */
  excluded?: number[];
  /** 있으면 숫자마다 X 버튼을 보여줌 */
  onToggleNumber?: (index: number) => void;
  /** 복습에서 뺀 주요 개념 위치 */
  excludedConcepts?: number[];
  /** 있으면 주요 개념마다 X 버튼을 보여줌 */
  onToggleConcept?: (index: number) => void;
};

function mask(sentence: string, value: string) {
  return sentence.split(value).join("▢▢");
}

const EyeBtn = ({ shown, onClick, label }: { shown: boolean; onClick: () => void; label: string }) => (
  <button className="reveal" aria-pressed={shown} onClick={onClick}>
    {shown ? `${label} 가리기` : `${label} 보기`}
  </button>
);

export default function ResultCard({ result, by, excluded = [], onToggleNumber, excludedConcepts = [], onToggleConcept }: Props) {
  const g = grade(result.score);
  const ex = new Set(excluded);
  const exC = new Set(excludedConcepts);
  const concepts = result.concepts ?? [];
  const [showNums, setShowNums] = useState(false);
  const [showConcepts, setShowConcepts] = useState(false);
  return (
    <>
      <div className="card score-card">
        <Gauge score={result.score} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className={`badge ${g.tone}`}>{g.label}</span>
          <span className="muted">{by ? `${by} 채점 · ` : "AI 채점 · "}참고 합격선 15점(60%)</span>
          <span className="muted">
            잘한 점 {result.strengths.length} · 보완점 {result.improvements.length} · 숫자 {result.keyNumbers.length} · 개념 {concepts.length}
          </span>
        </div>
      </div>
      {result.strengths.length > 0 && (
        <div className="card point good">
          <h2>
            <Check /> 잘한 점
          </h2>
          <ul className="plain">{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {result.improvements.length > 0 && (
        <div className="card point low">
          <h2>
            <Up /> 보완점
          </h2>
          <ul className="plain">{result.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {result.keyNumbers.length > 0 && (
        <div className="card">
          <div className="sec-head">
            <h2>꼭 외울 숫자</h2>
            <EyeBtn shown={showNums} onClick={() => setShowNums(!showNums)} label="숫자" />
          </div>
          {onToggleNumber && <p className="muted">외울 필요 없는 숫자는 X를 눌러 복습에서 빼세요.</p>}
          <div className="numbers">
            {result.keyNumbers.map((k, i) => (
              <div key={i} className={`number${ex.has(i) ? " off" : ""}`}>
                <strong className={showNums ? "" : "masked"} aria-label={showNums ? undefined : "가려진 숫자"}>
                  {showNums ? k.value : "▢▢"}
                  <small>{k.unit}</small>
                </strong>
                <span>{showNums ? k.sentence : mask(k.sentence, k.value)}</span>
                {onToggleNumber && (
                  <button
                    className="num-x"
                    aria-label={ex.has(i) ? `${k.value}${k.unit} 다시 복습에 넣기` : `${k.value}${k.unit} 복습에서 빼기`}
                    aria-pressed={ex.has(i)}
                    onClick={() => onToggleNumber(i)}
                  >
                    {ex.has(i) ? "↺" : "×"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {concepts.length > 0 && (
        <div className="card">
          <div className="sec-head">
            <h2>주요 개념</h2>
            <EyeBtn shown={showConcepts} onClick={() => setShowConcepts(!showConcepts)} label="답" />
          </div>
          {onToggleConcept && <p className="muted">단답형으로 복습할 필요 없는 개념은 X를 눌러 빼세요.</p>}
          <div className="numbers">
            {concepts.map((c, i) => (
              <div key={i} className={`number concept${exC.has(i) ? " off" : ""}`}>
                <span className="q">{c.question}</span>
                <strong className={showConcepts ? "" : "masked"}>{showConcepts ? c.answer : "▢▢▢"}</strong>
                {onToggleConcept && (
                  <button
                    className="num-x"
                    aria-label={exC.has(i) ? `${c.question} 다시 복습에 넣기` : `${c.question} 복습에서 빼기`}
                    aria-pressed={exC.has(i)}
                    onClick={() => onToggleConcept(i)}
                  >
                    {exC.has(i) ? "↺" : "×"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {result.transcript && (
        <details className="card">
          <summary style={{ fontWeight: 700, cursor: "pointer" }}>LLM이 읽은 내 답안</summary>
          <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{result.transcript}</p>
        </details>
      )}
      <p className="disclaimer">{DISCLAIMER}</p>
    </>
  );
}
