"use client";

import { useState } from "react";
import type { GradeResult, KeyNumber } from "@/lib/prompt";

// 기술사 합격 기준은 평균 60점. 25점 만점이면 15점, 10점 만점이면 6점.
export function grade(score: number, max = 25): { label: string; tone: "good" | "ok" | "low" } {
  if (score >= max * 0.72) return { label: "우수", tone: "good" };
  if (score >= max * 0.6) return { label: "합격권", tone: "ok" };
  return { label: "보완 필요", tone: "low" };
}

function Gauge({ score, max }: { score: number; max: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, score / max));
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`${max}점 만점에 ${score}점`}>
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
        / {max}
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
  "이 결과는 사용자가 연결한 AI(Gemini·ChatGPT)가 일반적인 답안 작성 기준으로 매긴 참고용 점수입니다. 한국산업인력공단의 공식 채점 기준이나 실제 시험 점수·합격 여부와 관련이 없으며, AI가 제시한 내용에는 사실과 다른 정보가 포함될 수 있으므로 수치와 기준은 반드시 교재 및 관계 법령으로 확인하시기 바랍니다.";

type Props = {
  result: GradeResult;
  /** 채점한 AI 이름 (예: Gemini) */
  by?: string;
  /** 빈칸 복습에서 뺀 숫자 위치 */
  excluded?: number[];
  /** 있으면 숫자마다 X 버튼을 보여줌 */
  onToggleNumber?: (index: number) => void;
  /** 있으면 숫자마다 펜(고치기) 버튼을 보여줌 */
  onEditNumber?: (index: number, next: KeyNumber) => void;
  /** 복습에서 뺀 주요 개념 위치 */
  excludedConcepts?: number[];
  /** 있으면 주요 개념마다 X 버튼을 보여줌 */
  onToggleConcept?: (index: number) => void;
  /** 별표(중요)한 숫자·개념 위치 */
  starred?: number[];
  starredConcepts?: number[];
  /** 있으면 숫자·개념마다 별표 버튼을 보여줌 (중요 문제 복습) */
  onStar?: (index: number, kind: "number" | "concept") => void;
};

/** 중요 표시 별 버튼 */
function StarButton({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button className={`num-star${on ? " on" : ""}`} aria-label={on ? `${label} 중요 표시 빼기` : `${label} 중요 표시`} aria-pressed={on} onClick={onClick}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
      </svg>
    </button>
  );
}

/** + 버튼을 누르면 아래로 블라인드처럼 내려오며 열리는 칸 */
const VERIFY =
  "AI가 추출한 내용으로, 법령·기준·수치에 부정확한 정보가 포함될 수 있습니다. 학습 전에 교재 및 법령 원문으로 반드시 확인하시기 바랍니다.";

function Blind({
  title,
  count,
  icon,
  tone,
  children,
}: {
  title: string;
  count: number;
  icon?: React.ReactNode;
  tone?: "good" | "low";
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = `blind-${title}`;
  return (
    <div className={`card blind${tone ? ` point ${tone}` : ""}`}>
      <button className="blind-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className="blind-title">
          {icon}
          {title} <small>{count}개</small>
        </span>
        <span className="blind-plus" aria-hidden="true">+</span>
      </button>
      <div id={id} className="blind-body" data-open={open} inert={!open}>
        <div className="blind-inner">{children}</div>
      </div>
    </div>
  );
}

const Pen = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
  </svg>
);

/** 꼭 외울 숫자 한 줄: 보기 / 고치기 */
function NumberRow({ k, off, onToggle, onEdit, star, onStar }: { k: KeyNumber; off: boolean; onToggle?: () => void; onEdit?: (next: KeyNumber) => void; star?: boolean; onStar?: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(k);
  if (editing && onEdit) {
    const value = draft.value.trim();
    const sentence = draft.sentence.trim();
    const ok = value !== "" && sentence.includes(value);
    return (
      <div className="number editing">
        <div className="num-edit-row">
          <input aria-label="숫자" value={draft.value} onChange={(e) => {
              const v = e.target.value;
              // 문장 속 예전 숫자도 함께 바꿔 줌
              const sentence = draft.value && draft.sentence.includes(draft.value) ? draft.sentence.replace(draft.value, v) : draft.sentence;
              setDraft({ ...draft, value: v, sentence });
            }} inputMode="decimal" />
          <input aria-label="단위" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} placeholder="단위" />
        </div>
        <textarea aria-label="문장" value={draft.sentence} onChange={(e) => setDraft({ ...draft, sentence: e.target.value })} style={{ minHeight: 64 }} />
        {!ok && <p className="warn">문장 안에 숫자 {value || "(빈칸)"}이(가) 그대로 들어 있어야 빈칸 퀴즈를 만들 수 있습니다.</p>}
        <div className="row">
          <button
            className="btn ghost"
            onClick={() => {
              setDraft(k);
              setEditing(false);
            }}
          >
            취소
          </button>
          <button
            className="btn"
            disabled={!ok}
            onClick={() => {
              onEdit({ value, unit: draft.unit.trim(), sentence });
              setEditing(false);
            }}
          >
            저장
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className={`number${off ? " off" : ""}${onEdit && onToggle ? " two" : ""}${onStar ? " starrable" : ""}`}>
      {onStar && <StarButton on={!!star} label={`${k.value}${k.unit}`} onClick={onStar} />}
      <div className="num-body">
        <strong>
          {k.value}
          <small>{k.unit}</small>
        </strong>
        <span>{k.sentence}</span>
      </div>
      {(onEdit || onToggle) && (
        <div className="num-actions">
          {onEdit && (
            <button
              className="num-x"
              aria-label={`${k.value}${k.unit} 고치기`}
              onClick={() => {
                setDraft(k);
                setEditing(true);
              }}
            >
              <Pen />
            </button>
          )}
          {onToggle && (
            <button className="num-x" aria-label={off ? `${k.value}${k.unit} 다시 복습에 넣기` : `${k.value}${k.unit} 복습에서 빼기`} aria-pressed={off} onClick={onToggle}>
              {off ? "↺" : "×"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ResultCard({ result, by, excluded = [], onToggleNumber, onEditNumber, excludedConcepts = [], onToggleConcept, starred = [], starredConcepts = [], onStar }: Props) {
  const max = result.max ?? 25;
  const g = grade(result.score, max);
  const type = max === 10 ? "단답형" : "서술형";
  const ex = new Set(excluded);
  const exC = new Set(excludedConcepts);
  const st = new Set(starred);
  const stC = new Set(starredConcepts);
  const concepts = result.concepts ?? [];

  return (
    <>
      <div className="card score-card">
        <Gauge score={result.score} max={max} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className={`badge ${g.tone}`}>{g.label}</span>
          <span className="muted">{`${by ? `${by} 채점` : "AI 채점"} · ${type} ${max}점 만점 · 참고 합격선 ${Math.round(max * 0.6)}점(60%)`}</span>
          <span className="muted">
            잘한 점 {result.strengths.length} · 보완점 {result.improvements.length} · 숫자 {result.keyNumbers.length} · 개념 {concepts.length}
          </span>
        </div>
      </div>
      <p className="ai-notice" role="note">
        <b>AI 채점 결과입니다.</b> 실제 기술사 시험의 채점 결과와 다를 수 있습니다.
      </p>
      {result.strengths.length > 0 && (
        <Blind title="잘한 점" count={result.strengths.length} icon={<Check />} tone="good">
          <ul className="plain">{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </Blind>
      )}
      {result.improvements.length > 0 && (
        <Blind title="보완점" count={result.improvements.length} icon={<Up />} tone="low">
          <ul className="plain">{result.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </Blind>
      )}
      {concepts.length > 0 && (
        <Blind title="주요 개념" count={concepts.length}>
          <p className="ai-caution" role="note">{VERIFY}</p>
          {onToggleConcept && <p className="muted">중요한 개념은 별표를 눌러 두면 중요 문제 복습에 나오고, 복습할 필요 없는 개념은 X를 눌러 빼세요.</p>}
          <div className="numbers">
            {concepts.map((c, i) => (
              <div key={i} className={`number concept${exC.has(i) ? " off" : ""}${onStar ? " starrable" : ""}`}>
                {onStar && <StarButton on={stC.has(i)} label={c.question} onClick={() => onStar(i, "concept")} />}
                <div className="concept-body">
                  <span className="q">{c.question}</span>
                  <strong>{c.answer}</strong>
                </div>
                {onToggleConcept && (
                  <div className="num-actions">
                  <button
                    className="num-x"
                    aria-label={exC.has(i) ? `${c.question} 다시 복습에 넣기` : `${c.question} 복습에서 빼기`}
                    aria-pressed={exC.has(i)}
                    onClick={() => onToggleConcept(i)}
                  >
                    {exC.has(i) ? "↺" : "×"}
                  </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Blind>
      )}
      {result.keyNumbers.length > 0 && (
        <Blind title="꼭 외울 숫자" count={result.keyNumbers.length}>
          <p className="ai-caution" role="note">{VERIFY}</p>
          {onToggleNumber && <p className="muted">중요한 숫자는 별표, AI가 잘못 읽은 숫자는 펜으로 고치기, 외울 필요 없는 숫자는 X로 복습에서 빼기를 누르세요.</p>}
          <div className="numbers">
            {result.keyNumbers.map((k, i) => (
              <NumberRow
                key={i}
                k={k}
                off={ex.has(i)}
                onToggle={onToggleNumber && (() => onToggleNumber(i))}
                onEdit={onEditNumber && ((next) => onEditNumber(i, next))}
                star={st.has(i)}
                onStar={onStar && (() => onStar(i, "number"))}
              />
            ))}
          </div>
        </Blind>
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
