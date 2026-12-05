"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { compressImage, savePhoto } from "@/lib/images";
import { PROVIDERS } from "@/lib/llm";
import { buildPrompt, QTYPES, type QType } from "@/lib/prompt";
import { addNote, getDraft, getSettings, requestPersist, saveDraft, editKeyNumber, toggleExcluded, toggleStar, type Note, type Settings } from "@/lib/store";
import { scanDataUrl } from "@/lib/scan";
import ResultCard from "./result-card";
import FollowUp from "./followup";

const MAX_PHOTOS = 4;

type Phase =
  | { kind: "edit" }
  | { kind: "loading" }
  | { kind: "done"; note: Note }
  | { kind: "raw"; text: string }
  | { kind: "error"; message: string };

export default function GradePage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [question, setQuestion] = useState("");
  const [qtype, setQtype] = useState<QType>("essay");
  // orig: 줄인 원본, scan: 스캔 보정본
  const [photos, setPhotos] = useState<{ orig: string; scan: string }[]>([]);
  const [useScan, setUseScan] = useState(true);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "edit" });
  const camRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSettings(getSettings());
    const d = getDraft();
    setQuestion(d.question);
    if (d.qtype) setQtype(d.qtype);
  }, []);

  useEffect(() => {
    if (settings) saveDraft({ question, answer: "", qtype });
  }, [question, qtype, settings]);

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

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const room = MAX_PHOTOS - photos.length;
      const next: { orig: string; scan: string }[] = [];
      for (const f of Array.from(files).slice(0, room)) {
        const orig = await compressImage(f);
        next.push({ orig, scan: await scanDataUrl(orig) });
      }
      setPhotos((p) => [...p, ...next]);
      if (files.length > room) setPhase({ kind: "error", message: `사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.` });
    } catch {
      setPhase({ kind: "error", message: "사진을 불러오지 못했어요. 다른 사진으로 해보세요." });
    } finally {
      setBusy(false);
    }
  }

  async function grade() {
    if (!settings) return;
    setPhase({ kind: "loading" });
    const prompt = buildPrompt({ field: settings.field, question, photoCount: photos.length, qtype });
    const images = photos.map((p) => (useScan ? p.scan : p.orig));
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: settings.provider, key: settings.apiKey, model: settings.model, prompt, images, max: QTYPES[qtype].max }),
      });
      const data = await res.json().catch(() => ({ error: res.status === 413 ? "사진 용량이 너무 커요. 장수를 줄여 주세요." : "채점에 실패했어요." }));
      if (!res.ok) return setPhase({ kind: "error", message: data.error ?? "채점에 실패했어요." });
      if (!data.result) return setPhase({ kind: "raw", text: data.text });
      const photoIds: string[] = [];
      for (const p of images) photoIds.push(await savePhoto(p));
      const note = addNote({ field: settings.field, question, photoIds, provider: settings.provider, result: data.result });
      void requestPersist();
      saveDraft({ question: "", answer: "", qtype });
      setPhase({ kind: "done", note });
    } catch {
      setPhase({ kind: "error", message: "네트워크 연결을 확인해 주세요." });
    }
  }

  function reset() {
    setQuestion("");
    setPhotos([]);
    setPhase({ kind: "edit" });
  }

  if (phase.kind === "done") {
    return (
      <main>
        <h1>채점 결과</h1>
        <ResultCard
          result={phase.note.result}
          by={PROVIDERS[phase.note.provider].label}
          excluded={phase.note.excluded}
          onToggleNumber={(i) => {
            const next = toggleExcluded(phase.note.id, i);
            if (next) setPhase({ kind: "done", note: next });
          }}
          onEditNumber={(i, kn) => {
            const next = editKeyNumber(phase.note.id, i, kn);
            if (next) setPhase({ kind: "done", note: next });
          }}
          excludedConcepts={phase.note.excludedConcepts}
          onToggleConcept={(i) => {
            const next = toggleExcluded(phase.note.id, i, "concept");
            if (next) setPhase({ kind: "done", note: next });
          }}
          starred={phase.note.starred}
          starredConcepts={phase.note.starredConcepts}
          onStar={(i, kind) => {
            const next = toggleStar(phase.note.id, i, kind);
            if (next) setPhase({ kind: "done", note: next });
          }}
        />
        <FollowUp note={phase.note} onChange={(note) => setPhase({ kind: "done", note })} />
        <p className="muted">사진과 결과를 이 폰의 내 노트에 저장했어요. 숫자와 주요 개념은 복습에 나옵니다.</p>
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
      <div className="seg" role="group" aria-label="문제 유형">
        {(Object.keys(QTYPES) as QType[]).map((t) => (
          <button key={t} aria-pressed={qtype === t} onClick={() => setQtype(t)}>
            {QTYPES[t].label} <small>{QTYPES[t].max}점</small>
          </button>
        ))}
      </div>
      <label htmlFor="q">문제</label>
      <textarea
        id="q"
        style={{ minHeight: 90 }}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="문제를 입력하세요"
      />
      <div className="card">
        <h2>필기 답안 사진</h2>
        <p className="muted">답안지를 밝은 곳에서 위에서 찍어 주세요. 여러 장이면 순서대로 올려요 (최대 {MAX_PHOTOS}장).</p>
        {photos.length > 0 && (
          <div className="photos">
            {photos.map((p, i) => (
              <div key={i} className="photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={useScan ? p.scan : p.orig} alt={`답안 사진 ${i + 1}${useScan ? " (스캔 보정)" : ""}`} />
                <span className="photo-no">{i + 1}</span>
                <button aria-label={`사진 ${i + 1} 빼기`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
        <input ref={albumRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
        <div className="row">
          <button className="btn ghost" disabled={busy || photos.length >= MAX_PHOTOS} onClick={() => camRef.current?.click()}>
            카메라로 찍기
          </button>
          <button className="btn ghost" disabled={busy || photos.length >= MAX_PHOTOS} onClick={() => albumRef.current?.click()}>
            앨범에서 고르기
          </button>
        </div>
        {photos.length > 0 && (
          <label className="scan-toggle">
            스캔본처럼 보정해서 보내기 (그림자 제거, 글씨 진하게)
            <input type="checkbox" checked={useScan} onChange={(e) => setUseScan(e.target.checked)} />
          </label>
        )}
        {busy && <p className="muted">사진을 스캔본처럼 보정하는 중…</p>}
      </div>
      {phase.kind === "error" && <p className="warn">{phase.message}</p>}
      {phase.kind === "raw" && (
        <div className="card">
          <p className="warn">점수 형식을 읽지 못했어요. 다시 채점해 보세요. LLM 답변은 아래와 같아요.</p>
          <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{phase.text}</p>
        </div>
      )}
      <button className="btn" onClick={grade} disabled={phase.kind === "loading" || busy || !question.trim() || photos.length === 0}>
        {phase.kind === "loading" ? `${provider.label}가 사진을 읽고 채점 중…` : "채점하기"}
      </button>
      <p className="muted token-note">이 채점은 연결한 {provider.label}의 토큰(API 사용량)을 사용합니다.</p>
    </main>
  );
}
