"use client";

import { useEffect, useState } from "react";
import { DEFAULT_MODELS, PROVIDERS, type Provider } from "@/lib/llm";
import { markBackedUp, reopenGuide } from "@/lib/onboarding";
import { exportBackup, getNotes, getSettings, importBackup, saveSettings, type Settings } from "@/lib/store";

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [saved, setSaved] = useState(false);
  const [backupMsg, setBackupMsg] = useState("");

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
      <div className="card" id="backup">
        <h2>백업</h2>
        <p className="muted">채점한 문제는 이 폰에만 저장돼요. 폰을 바꾸거나 브라우저 데이터를 지우기 전에 백업 파일을 받아두세요.</p>
        <div className="row">
          <button
            className="btn ghost"
            onClick={async () => {
              const blob = new Blob([await exportBackup()], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `gisulsa-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
              markBackedUp();
              setBackupMsg(`노트 ${getNotes().length}개를 백업했어요.`);
            }}
          >
            백업 받기
          </button>
          <label className="btn ghost" style={{ color: "var(--ink)", fontSize: 15 }}>
            복원하기
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setBackupMsg(`노트 ${await importBackup(await f.text())}개를 불러왔어요.`);
                } catch (err) {
                  setBackupMsg(err instanceof Error ? err.message : "불러오지 못했어요.");
                }
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {backupMsg && <p className="muted">{backupMsg}</p>}
      </div>
      <button className="btn ghost" onClick={reopenGuide}>
        사용 가이드 다시 보기
      </button>
    </main>
  );
}
