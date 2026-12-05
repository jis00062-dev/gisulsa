"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { isCorrect, isShortAnswerCorrect, makeQuiz } from "@/lib/quiz";
import { getNotes, quizConcepts, quizNumbers, reviewOrder, updateNote, type Note } from "@/lib/store";

// misses 키: 숫자 빈칸은 0부터, 주요 개념은 1000 + 원래 위치
const CONCEPT_BASE = 1000;

export default function QuizPage() {
  const [queue, setQueue] = useState<Note[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [overrides, setOverrides] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);

  useEffect(() => setQueue(reviewOrder(getNotes()).slice(0, 5)), []);
  const note = queue?.[idx];
  const sentences = useMemo(() => (note ? makeQuiz(quizNumbers(note)) : []), [note]);
  const concepts = useMemo(() => (note ? quizConcepts(note) : []), [note]);
  const blanks = sentences.flat().flatMap((s) => (s.kind === "blank" ? [s] : []));

  if (!queue) return <main />;
  if (queue.length === 0) {
    return (
      <main>
        <h1>복습</h1>
        <p className="muted">채점한 문제가 생기면 숫자 빈칸과 주요 개념 단답형 문제가 나와요.</p>
        <Link className="btn" href="/">채점하러 가기</Link>
      </main>
    );
  }
  if (!note) {
    return (
      <main>
        <h1>복습</h1>
        <div className="card blue"><h2>오늘 복습 끝!</h2><p className="muted">틀린 문제는 다음에 먼저 나와요.</p></div>
        <button className="btn" onClick={() => { setQueue(reviewOrder(getNotes()).slice(0, 5)); setIdx(0); }}>한 번 더</button>
      </main>
    );
  }

  const numOk = (id: number, answer: string) => isCorrect(inputs[id] ?? "", answer);
  const conOk = (i: number, answer: string) => overrides.has(CONCEPT_BASE + i) || isShortAnswerCorrect(inputs[CONCEPT_BASE + i] ?? "", answer);
  const wrongNums = blanks.filter((b) => !numOk(b.id, b.answer));
  const wrongCons = concepts.filter((c) => !conOk(c.i, c.answer));

  function check() {
    if (!note) return;
    const misses = { ...note.misses };
    const bump = (key: number, ok: boolean) => (misses[key] = ok ? Math.max(0, (misses[key] ?? 0) - 1) : (misses[key] ?? 0) + 1);
    for (const b of blanks) bump(b.id, numOk(b.id, b.answer));
    for (const c of concepts) bump(CONCEPT_BASE + c.i, conOk(c.i, c.answer));
    updateNote({ ...note, misses, lastQuizAt: new Date().toISOString() });
    setChecked(true);
  }

  function markRight(i: number) {
    if (!note) return;
    const key = CONCEPT_BASE + i;
    setOverrides(new Set(overrides).add(key));
    // 방금 틀림으로 기록된 것을 되돌림 (저장된 최신 노트 기준)
    const fresh = getNotes().find((n) => n.id === note.id) ?? note;
    const misses = { ...fresh.misses, [key]: Math.max(0, (fresh.misses[key] ?? 1) - 1) };
    updateNote({ ...fresh, misses });
  }

  function reset() {
    setInputs({});
    setOverrides(new Set());
    setChecked(false);
  }

  function next() {
    setIdx(idx + 1);
    reset();
  }

  const total = blanks.length + concepts.length;
  const wrongCount = wrongNums.length + wrongCons.length;

  return (
    <main>
      <h1>복습</h1>
      <p className="muted">
        {idx + 1} / {queue.length} · 숫자 {blanks.length}칸 · 단답형 {concepts.length}문제
      </p>
      <div className="card">
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}>{note.question}</span>
      </div>

      {sentences.length > 0 && (
        <div className="card">
          <h2>숫자 빈칸</h2>
          {sentences.map((segs, i) => (
            <p key={i} className="sentence">
              {segs.map((s, j) =>
                s.kind === "text" ? (
                  <span key={j}>{s.text}</span>
                ) : (
                  <input
                    key={j}
                    aria-label={`빈칸 ${s.id + 1}`}
                    inputMode="decimal"
                    className={`blank ${checked ? (numOk(s.id, s.answer) ? "ok" : "no") : ""}`}
                    value={inputs[s.id] ?? ""}
                    onChange={(e) => { setInputs({ ...inputs, [s.id]: e.target.value }); setChecked(false); }}
                  />
                ),
              )}
            </p>
          ))}
          {checked && wrongNums.length > 0 && <p className="muted">정답: {wrongNums.map((w) => w.answer).join(", ")}</p>}
        </div>
      )}

      {concepts.length > 0 && (
        <div className="card">
          <h2>주요 개념 단답형</h2>
          {concepts.map((c) => {
            const key = CONCEPT_BASE + c.i;
            const ok = conOk(c.i, c.answer);
            return (
              <div key={c.i} className="short">
                <label className="q" htmlFor={`c${c.i}`}>{c.question}</label>
                <input
                  id={`c${c.i}`}
                  className={checked ? (ok ? "ok" : "no") : ""}
                  value={inputs[key] ?? ""}
                  onChange={(e) => { setInputs({ ...inputs, [key]: e.target.value }); setChecked(false); }}
                  placeholder="짧게 답하기"
                />
                {checked && !ok && (
                  <>
                    <p className="muted">정답: <b style={{ color: "var(--ink)" }}>{c.answer}</b></p>
                    {(inputs[key] ?? "").trim() && (
                      <button className="fix" onClick={() => markRight(c.i)}>같은 뜻이에요, 맞은 걸로</button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {checked && (
        <div className="card">{wrongCount === 0 ? `${total}문제 모두 정답이에요.` : `${total}문제 중 ${wrongCount}개 틀렸어요. 이 문제는 다음에 먼저 나와요.`}</div>
      )}
      <div className="row">
        <button className="btn ghost" onClick={reset}>다시 풀기</button>
        {checked ? <button className="btn" onClick={next}>다음 문제</button> : <button className="btn" onClick={check}>정답 확인</button>}
      </div>
    </main>
  );
}
