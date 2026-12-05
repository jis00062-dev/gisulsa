"use client";

import { useEffect, useState } from "react";
import { DEFAULT_MODELS, PROVIDERS, type Provider } from "@/lib/llm";
import { getSettings, saveSettings, type Settings } from "@/lib/store";

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => setS(getSettings()), []);
  if (!s) return <main />;

  const pick = (provider: Provider) => setS({ ...s, provider, model: DEFAULT_MODELS[provider], apiKey: "" });
  const info = PROVIDERS[s.provider];

  return (
    <main>
      <h1>설정</h1>
      <div className="card">
        <h2>사용할 LLM</h2>
        <div className="seg" role="group" aria-label="LLM 선택">
          {(Object.keys(PROVIDERS) as Provider[]).map((p) => (
            <button key={p} aria-pressed={s.provider === p} onClick={() => pick(p)}>
              {PROVIDERS[p].label}
            </button>
          ))}
        </div>
        <p className="muted">{info.keyHelp}</p>
        <a className="btn ghost" href={info.keyUrl} target="_blank" rel="noreferrer">
          {info.label} API 키 발급하러 가기
        </a>
        <label htmlFor="key">API 키</label>
        <input id="key" type="password" autoComplete="off" value={s.apiKey} onChange={(e) => setS({ ...s, apiKey: e.target.value.trim() })} placeholder="복사한 키를 붙여넣으세요" />
        <p className="muted">키는 이 기기에만 저장되고, 채점할 때 LLM으로 전달만 해요.</p>
      </div>
      <div className="card">
        <label htmlFor="field">내 종목</label>
        <input id="field" value={s.field} onChange={(e) => setS({ ...s, field: e.target.value })} placeholder="예: 토목시공" />
        <label htmlFor="model">모델 (보통은 그대로 두세요)</label>
        <input id="model" value={s.model} onChange={(e) => setS({ ...s, model: e.target.value.trim() })} />
      </div>
      <button
        className="btn"
        onClick={() => {
          saveSettings(s);
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        }}
      >
        {saved ? "저장했어요" : "저장"}
      </button>
    </main>
  );
}
