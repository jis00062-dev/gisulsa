"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PROVIDERS } from "@/lib/llm";
import { buildPrompt, type GradeResult } from "@/lib/prompt";
import { addNote, getDraft, getSettings, requestPersist, saveDraft, type Settings } from "@/lib/store";
import ResultCard from "./result-card";

type Phase = { kind: "edit" } | { kind: "loading" } | { kind: "done"; result: GradeResult } | { kind: "raw"; text: string } | { kind: "error"; message: string };

export default function GradePage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [phase, setPhase] = useState<Phase>({ kind: "edit" });

  useEffect(() => {
    setSettings(getSettings());
    const d = getDraft();
    setQuestion(d.question);
    setAnswer(d.answer);
  }, []);

  useEffect(() => {
    if (settings) saveDraft({ question, answer });
  }, [question, answer, settings]);

  if (!settings) return <main />;

  if (!settings.apiKey) {
    return (
      <main>
        <h1>답안 채점</h1>
        <div className="card blue">
          <h2>먼저 내 LLM을 연결해 주세요</h2>
          <p className="muted">ChatGPT 또는 Gemini의 API 키를 한 번만 등록하면, 그다음부터는 채점 버튼 한 번으로 끝나요.</p>
          <Link className="btn" href="/settings">
            LLM 연결하기
          </Link>
        </div>
      </main>
    );
  }

  const provider = PROVIDERS[settings.provider];

  async function grade() {
    if (!settings) return;
    setPhase({ kind: "loading" });
    const prompt = buildPrompt({ field: settings.field, question, answer });
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: settings.provider, key: settings.apiKey, model: settings.model, prompt }),
      });
      const data = await res.json();
      if (!res.ok) return setPhase({ kind: "error", message: data.error ?? "채점에 실패했어요." });
      if (!data.result) return setPhase({ kind: "raw", text: data.text });
      addNote({ field: settings.field, question, answer, provider: settings.provider, result: data.result });
      void requestPersist();
      saveDraft({ question: "", answer: "" });
      setPhase({ kind: "done", result: data.result });
    } catch {
      setPhase({ kind: "error", message: "네트워크 연결을 확인해 주세요." });
    }
  }

  function reset() {
    setQuestion("");
    setAnswer("");
    setPhase({ kind: "edit" });
  }

  if (phase.kind === "done") {
    return (
      <main>
        <h1>채점 결과</h1>
        <ResultCard result={phase.result} />
        <p className="muted">이 폰의 내 노트에 저장했어요. 핵심 숫자는 숫자 복습에 나옵니다.</p>
        <div className="row">
          <button className="btn ghost" onClick={reset}>
            새 문제 채점
          </button>
          <Link className="btn" href="/quiz">
            바로 복습하기
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>답안 채점</h1>
        <Link href="/settings" className="chip">
          {provider.label} 연결됨
        </Link>
      </div>
      <label htmlFor="q">문제</label>
      <textarea id="q" style={{ minHeight: 80 }} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="예: 콘크리트 압축강도 시험의 공시체 규격과 양생 조건을 설명하시오." />
      <label htmlFor="a">내 답안</label>
      <textarea id="a" style={{ minHeight: 220 }} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="작성한 답안을 붙여넣으세요." />
      {phase.kind === "error" && <p className="warn">{phase.message}</p>}
      {phase.kind === "raw" && (
        <div className="card">
          <p className="warn">점수 형식을 읽지 못했어요. 다시 채점해 보세요. LLM 답변은 아래와 같아요.</p>
          <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{phase.text}</p>
        </div>
      )}
      <button className="btn" onClick={grade} disabled={phase.kind === "loading" || !question.trim() || !answer.trim()}>
        {phase.kind === "loading" ? `${provider.label}가 채점 중…` : "채점하기"}
      </button>
    </main>
  );
}
