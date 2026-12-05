"use client";

import { useEffect, useState } from "react";
import { DEFAULT_MODELS, PROVIDERS, type Provider } from "@/lib/llm";
import { isStandalone, markBackedUp, platform, reopenGuide, type Platform } from "@/lib/onboarding";
import { onInstallPrompt, runInstall, type InstallEvent } from "@/lib/install";
import { exportBackup, getNotes, getSettings, importBackup, saveSettings, type Settings } from "@/lib/store";

/** 홈 화면 바로가기 원버튼. Android Chrome 등은 바로 설치 창, iPhone은 브라우저가 막아 두어 순서를 안내. */
function InstallCard() {
  const [os, setOs] = useState<Platform>("other");
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [help, setHelp] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setOs(platform(navigator.userAgent));
    setInstalled(isStandalone());
    return onInstallPrompt(setPrompt);
  }, []);

  if (installed) {
    return (
      <div className="card">
        <h2>홈 화면 바로가기</h2>
        <p className="muted">지금 홈 화면 앱으로 열려 있습니다.</p>
      </div>
    );
  }
  return (
    <div className="card" id="install">
      <h2>홈 화면 바로가기</h2>
      <p className="muted">홈 화면에 추가하면 앱처럼 바로 열 수 있고, 저장된 기록도 더 안전하게 유지됩니다.</p>
      <button
        className="btn"
        onClick={async () => {
          if (prompt) {
            setMsg((await runInstall()) ? "홈 화면에 추가했습니다." : "");
          } else setHelp(!help);
        }}
      >
        홈 화면에 바로가기 만들기
      </button>
      {msg && <p className="muted">{msg}</p>}
      {help &&
        (os === "ios" ? (
          <>
            <p className="muted">iPhone은 보안 정책상 버튼 한 번으로 추가할 수 없어, 아래 순서로 추가해 주세요.</p>
            <ol className="install-steps">
              <li>Safari 아래쪽(또는 위쪽)의 공유 버튼(□↑)을 누릅니다.</li>
              <li>목록에서 <b>홈 화면에 추가</b>를 누릅니다.</li>
              <li>홈 화면의 아이콘으로 열고 코드를 한 번 더 입력합니다.</li>
            </ol>
            <p className="muted">홈 화면 앱은 Safari와 저장 공간이 따로입니다. Safari에서 채점한 기록은 아래 백업으로 옮겨 주세요.</p>
          </>
        ) : (
          <p className="muted">
            이미 추가했거나 브라우저가 바로 설치를 지원하지 않는 경우입니다. 브라우저 메뉴(⋮)에서 <b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 눌러 주세요.
          </p>
        ))}
    </div>
  );
}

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
      <InstallCard />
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
