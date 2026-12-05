"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { isCorrect, isShortAnswerCorrect, makeQuiz } from "@/lib/quiz";
import { getNotes, quizConcepts, quizCount, quizNumbers, shuffle, updateNote, type Note } from "@/lib/store";

// misses 키: 숫자 빈칸은 0부터, 주요 개념은 1000 + 원래 위치
const CONCEPT_BASE = 1000;

type Mode = "all" | "pick" | "star";
type Session = { mode: Mode; queue: Note[] };

const ico = (d: string) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { month: "short", day: "numeric" });

/** 복습 탭: 전체(무작위) / 선택 / 중요 세 코너 */
export default function QuizPage() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [view, setView] = useState<"menu" | "pick" | Session>("menu");

  useEffect(() => setNotes(getNotes()), []);
  if (!notes) return <main />;

  const reviewable = notes.filter((n) => quizCount(n) > 0);
  const important = notes.filter((n) => quizCount(n, true) > 0);
  const importantCount = important.reduce((a, n) => a + quizCount(n, true), 0);
  const back = () => {
    setNotes(getNotes());
    setView("menu");
  };

  if (view === "pick") {
    return (
      <main>
        <button className="back-link" onClick={back}>‹ 복습 코너</button>
        <h1>선택 문제 복습하기</h1>
        <p className="muted">복습할 문제를 선택하십시오.</p>
        <div className="pick-list">
          {notes.map((n) => {
            const c = quizCount(n);
            return (
              <button key={n.id} className="corner" disabled={c === 0} onClick={() => setView({ mode: "pick", queue: [n] })}>
                <span style={{ minWidth: 0 }}>
                  <b style={{ fontSize: 15 }}>{n.question}</b>
                  <small>
                    {fmtDate(n.createdAt)} · {n.result.score}/{n.result.max ?? 25}점 · {c > 0 ? `복습 ${c}개` : "복습할 숫자·개념 없음"}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      </main>
    );
  }

  if (view !== "menu") {
    return <QuizRun key={view.mode + view.queue.map((n) => n.id).join()} session={view} onExit={back} onAgain={() => start(view.mode)} />;
  }

  function start(mode: Mode) {
    const fresh = getNotes();
    setNotes(fresh);
    if (mode === "pick") return setView("pick");
    const queue = shuffle(fresh.filter((n) => quizCount(n, mode === "star") > 0));
    setView({ mode, queue });
  }

  if (notes.length === 0) {
    return (
      <main>
        <h1>복습</h1>
        <p className="muted">채점한 문제가 쌓이면 핵심 수치와 핵심 개념을 점검하는 문제가 이곳에 준비됩니다.</p>
        <Link className="btn" href="/">채점하러 가기</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>복습</h1>
      <div className="corners">
        <button className="corner" disabled={reviewable.length === 0} onClick={() => start("all")}>
          <span className="corner-icon">{ico("M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5")}</span>
          <span>
            <b>전체 문제 복습하기 (무작위)</b>
            <small>채점한 문제 {reviewable.length}개를 무작위 순서로 풉니다.</small>
          </span>
        </button>
        <button className="corner" onClick={() => start("pick")}>
          <span className="corner-icon">{ico("M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01")}</span>
          <span>
            <b>선택 문제 복습하기</b>
            <small>채점한 문제 목록에서 골라 복습합니다.</small>
          </span>
        </button>
        <button className="corner" disabled={important.length === 0} onClick={() => start("star")}>
          <span className="corner-icon">{ico("M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z")}</span>
          <span>
            <b>중요 문제 복습하기</b>
            <small>
              {importantCount > 0
                ? "별표한 숫자·개념만 풉니다."
                : "채점 결과나 내 노트에서 숫자·개념 옆 별표를 누르면 여기에 나옵니다."}
            </small>
          </span>
        </button>
      </div>
    </main>
  );
}

function QuizRun({ session, onExit, onAgain }: { session: Session; onExit: () => void; onAgain: () => void }) {
  const { queue } = session;
  const onlyStarred = session.mode === "star";
  const title = session.mode === "all" ? "전체 문제 복습" : session.mode === "star" ? "중요 문제 복습" : "선택 문제 복습";
  const [idx, setIdx] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [overrides, setOverrides] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);

  // 푸는 동안 별표·X를 바꿔도 최신 노트 기준으로
  const note = useMemo(() => {
    const q = queue[idx];
    return q ? (getNotes().find((n) => n.id === q.id) ?? q) : undefined;
  }, [queue, idx]);
  const sentences = useMemo(() => (note ? makeQuiz(quizNumbers(note, onlyStarred)) : []), [note, onlyStarred]);
  const concepts = useMemo(() => (note ? quizConcepts(note, onlyStarred) : []), [note, onlyStarred]);
  const blanks = sentences.flat().flatMap((s) => (s.kind === "blank" ? [s] : []));

  if (!note) {
    return (
      <main>
        <button className="back-link" onClick={onExit}>‹ 복습 코너</button>
        <h1>{title}</h1>
        {queue.length === 0 ? (
          <p className="muted">복습할 문제가 없습니다.</p>
        ) : (
          <div className="card blue"><h2>복습을 마쳤습니다</h2><p className="muted">{queue.length}문제를 모두 점검했습니다. 반복할수록 답안에 정확한 수치가 남습니다.</p></div>
        )}
        <div className="row">
          <button className="btn ghost" onClick={onExit}>복습 코너로</button>
          {queue.length > 0 && <button className="btn" onClick={() => (session.mode === "pick" ? (setIdx(0), reset()) : onAgain())}>한 번 더</button>}
        </div>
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
    // 중요 문제 복습은 일부 숫자만 나와 빈칸 번호가 달라지므로 숫자 기록은 남기지 않음
    if (!onlyStarred) for (const b of blanks) bump(b.id, numOk(b.id, b.answer));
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
      <button className="back-link" onClick={onExit}>‹ 복습 코너</button>
      <h1>{title}</h1>
      <p className="muted">
        {idx + 1} / {queue.length} · 핵심 수치 {blanks.length}개 · 핵심 개념 {concepts.length}문항
      </p>
      <div className="card">
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--sub)", display: "block", marginBottom: 4 }}>출제 문제</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>{note.question}</span>
      </div>

      {sentences.length > 0 && (
        <div className="card">
          <h2>핵심 수치 점검</h2>
          <p className="muted" style={{ marginTop: -4 }}>답안의 정확도를 좌우하는 기준 수치입니다. 빈칸에 들어갈 값을 입력하십시오.</p>
          {sentences.map((segs, i) => {
            const bs = segs.flatMap((x) => (x.kind === "blank" ? [x] : []));
            const wrong = checked ? bs.filter((b) => !numOk(b.id, b.answer)) : [];
            const allOk = checked && wrong.length === 0;
            return (
              <div key={i} className="fill">
                <span className={`fill-no${checked ? (allOk ? " ok" : " no") : ""}`} aria-hidden="true">
                  {checked ? (allOk ? "✓" : "!") : i + 1}
                </span>
                <div style={{ minWidth: 0 }}>
                  <p className="sentence">
                    {segs.map((x, j) =>
                      x.kind === "text" ? (
                        <span key={j}>{x.text}</span>
                      ) : (
                        <input
                          key={j}
                          aria-label={`빈칸 ${x.id + 1}`}
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="?"
                          className={`blank ${checked ? (numOk(x.id, x.answer) ? "ok" : "no") : ""}`}
                          value={inputs[x.id] ?? ""}
                          onChange={(e) => { setInputs({ ...inputs, [x.id]: e.target.value }); setChecked(false); }}
                        />
                      ),
                    )}
                  </p>
                  {wrong.length > 0 && (
                    <p className="fill-answer">
                      기준값 {wrong.map((w) => <b key={w.id}>{w.answer}</b>)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {concepts.length > 0 && (
        <div className="card">
          <h2>핵심 개념 점검</h2>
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
                  placeholder="핵심어로 답하십시오"
                />
                {checked && !ok && (
                  <>
                    <p className="muted">모범 답안 <b style={{ color: "var(--ink)" }}>{c.answer}</b></p>
                    {(inputs[key] ?? "").trim() && (
                      <button className="fix" onClick={() => markRight(c.i)}>같은 의미로 답했습니다</button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {checked && (
        <div className="card">{wrongCount === 0 ? `${total}문항 모두 정확히 기억하고 있습니다.` : `${total}문항 중 ${total - wrongCount}문항을 맞혔습니다. 표시된 기준값을 다시 확인하십시오.`}</div>
      )}
      <div className="row">
        <button className="btn ghost" onClick={reset}>다시 풀기</button>
        {checked ? <button className="btn" onClick={next}>{idx + 1 < queue.length ? "다음 문제" : "복습 마치기"}</button> : <button className="btn" onClick={check}>정답 확인</button>}
      </div>
    </main>
  );
}
