"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { isCorrect, makeQuiz } from "@/lib/quiz";
import { getNotes, quizNumbers, reviewOrder, updateNote, type Note } from "@/lib/store";

export default function QuizPage() {
  const [queue, setQueue] = useState<Note[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);

  useEffect(() => setQueue(reviewOrder(getNotes()).slice(0, 5)), []);
  const note = queue?.[idx];
  const sentences = useMemo(() => (note ? makeQuiz(quizNumbers(note)) : []), [note]);
  const blanks = sentences.flat().filter((s) => s.kind === "blank");

  if (!queue) return <main />;
  if (queue.length === 0) {
    return (
      <main>
        <h1>숫자 복습</h1>
        <p className="muted">채점한 문제가 생기면 핵심 숫자가 빈칸으로 나와요.</p>
        <Link className="btn" href="/">채점하러 가기</Link>
      </main>
    );
  }
  if (!note) {
    return (
      <main>
        <h1>숫자 복습</h1>
        <div className="card blue"><h2>오늘 복습 끝!</h2><p className="muted">틀린 문제는 다음에 먼저 나와요.</p></div>
        <button className="btn" onClick={() => { setQueue(reviewOrder(getNotes()).slice(0, 5)); setIdx(0); }}>한 번 더</button>
      </main>
    );
  }

  const wrong = blanks.filter((b) => b.kind === "blank" && !isCorrect(inputs[b.id] ?? "", b.answer));

  function check() {
    if (!note) return;
    const misses = { ...note.misses };
    for (const b of blanks) if (b.kind === "blank") misses[b.id] = isCorrect(inputs[b.id] ?? "", b.answer) ? Math.max(0, (misses[b.id] ?? 0) - 1) : (misses[b.id] ?? 0) + 1;
    updateNote({ ...note, misses, lastQuizAt: new Date().toISOString() });
    setChecked(true);
  }

  function next() {
    setIdx(idx + 1);
    setInputs({});
    setChecked(false);
  }

  return (
    <main>
      <h1>숫자 복습</h1>
      <p className="muted">{idx + 1} / {queue.length} · 빈칸 {blanks.length}개</p>
      <div className="card">
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}>{note.question}</span>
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
                  className={`blank ${checked ? (isCorrect(inputs[s.id] ?? "", s.answer) ? "ok" : "no") : ""}`}
                  value={inputs[s.id] ?? ""}
                  onChange={(e) => { setInputs({ ...inputs, [s.id]: e.target.value }); setChecked(false); }}
                />
              ),
            )}
          </p>
        ))}
      </div>
      {checked && (
        <div className="card">
          {wrong.length === 0 ? "모두 정답이에요." : `${wrong.length}칸 틀렸어요. 정답: ${wrong.map((w) => (w.kind === "blank" ? w.answer : "")).join(", ")}`}
        </div>
      )}
      <div className="row">
        <button className="btn ghost" onClick={() => { setInputs({}); setChecked(false); }}>다시 풀기</button>
        {checked ? <button className="btn" onClick={next}>다음 문제</button> : <button className="btn" onClick={check}>정답 확인</button>}
      </div>
    </main>
  );
}
