"use client";

import { useState } from "react";
import { buildFollowupPrompt } from "@/lib/prompt";
import { addFollowup, getSettings, type Note } from "@/lib/store";
import { PROVIDERS } from "@/lib/llm";

/** 채점 결과 아래 "추가 질문하기": 질문하면 연결한 AI가 답안과 채점 결과를 보고 답함. 질문·답변은 노트에 저장. */
export default function FollowUp({ note, onChange }: { note: Note; onChange: (n: Note) => void }) {
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = note.followups ?? [];

  async function send() {
    const q = ask.trim();
    if (!q || busy) return;
    const s = getSettings();
    if (!s.apiKey) return setError("설정에서 AI 키를 먼저 넣어 주세요.");
    setBusy(true);
    setError("");
    const prompt = buildFollowupPrompt({ field: note.field, question: note.question, result: note.result, history: list, ask: q });
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: s.provider, key: s.apiKey, model: s.model, prompt, images: [] }),
      });
      const data = await res.json().catch(() => ({ error: "답변을 받지 못했어요." }));
      const text = typeof data.text === "string" ? data.text.trim() : "";
      if (!res.ok || !text) return setError(data.error ?? "답변을 받지 못했어요.");
      const next = addFollowup(note.id, q, text);
      if (next) onChange(next);
      setAsk("");
    } catch {
      setError("네트워크 연결을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card followup">
      <h2>추가 질문하기</h2>
      <p className="muted">채점 결과나 답안에 대해 궁금한 걸 물어보세요. 답안과 채점 결과를 보고 {PROVIDERS[note.provider].label}가 답해요.</p>
      {list.map((f, i) => (
        <div key={i} className="qa">
          <p className="qa-q">{f.q}</p>
          <p className="qa-a">{f.a}</p>
        </div>
      ))}
      {list.length > 0 && (
        <p className="ai-caution" role="note">
          AI가 작성한 답변으로, 법령·기준·수치에 부정확한 정보가 포함될 수 있습니다. 교재 및 법령 원문으로 반드시 확인하시기 바랍니다.
        </p>
      )}
      <textarea
        value={ask}
        onChange={(e) => setAsk(e.target.value)}
        placeholder="예) 보완점에 나온 양생 온도 기준을 답안에 어떻게 쓰면 좋을까요?"
        aria-label="추가 질문"
        style={{ minHeight: 80 }}
      />
      {error && <p className="warn">{error}</p>}
      <button className="btn" onClick={send} disabled={busy || !ask.trim()}>
        {busy ? "답변 기다리는 중…" : "질문하기"}
      </button>
      <p className="muted token-note">질문 답변에도 연결한 AI의 토큰(API 사용량)이 사용됩니다.</p>
    </div>
  );
}
