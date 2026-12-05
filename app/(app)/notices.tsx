"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  backupSnoozeUntil,
  dismissInstall,
  finishGuide,
  GUIDE_EVENT,
  guideDone,
  installDismissedRecently,
  isStandalone,
  lastBackupAt,
  platform,
  shouldRemindBackup,
  snoozeBackup,
  type Platform,
} from "@/lib/onboarding";
import { getNotes } from "@/lib/store";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const STEPS = [
  {
    title: "AI 키 연결하기",
    body: (
      <>
        <p>
          채점은 이용자 본인의 AI 키로 진행됩니다. <b>Google AI Studio</b>에서 Google 계정으로 로그인한 뒤 <b>Create API key</b>를 눌러 키를 복사해 주세요.
          무료 한도 안에서는 비용이 들지 않습니다.
        </p>
        <p>
          복사한 키는 <b>설정 → API 키</b> 칸에 붙여넣고 저장하면 됩니다.
        </p>
      </>
    ),
    link: { href: "https://aistudio.google.com/apikey", label: "Google AI Studio 열기" },
  },
  {
    title: "문제 유형과 문제 입력",
    body: (
      <p>
        채점 화면 맨 위에서 <b>단답형(10점)</b> 또는 <b>서술형(25점)</b>을 고르고, 시험 문제를 그대로 입력해 주세요. 유형에 맞는 기준으로 채점합니다.
      </p>
    ),
  },
  {
    title: "답안 사진 찍고 채점",
    body: (
      <p>
        손으로 쓴 답안지를 밝은 곳에서 위에서 찍어 올리고(최대 4장) <b>채점하기</b>를 누르면 됩니다. 결과의 숫자와 개념은 <b>복습</b> 탭에서 빈칸·단답형 퀴즈로 다시
        풀 수 있습니다.
      </p>
    ),
  },
];

function Guide({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const done = () => {
    finishGuide();
    onClose();
  };
  return (
    <div className="sheet-bg" role="dialog" aria-modal="true" aria-labelledby="guide-title">
      <div className="sheet guide">
        <div className="guide-top">
          <span className="muted">
            사용 가이드 {i + 1}/{STEPS.length}
          </span>
          <button className="link-btn" onClick={done}>
            건너뛰기
          </button>
        </div>
        <h2 id="guide-title">{step.title}</h2>
        <div className="guide-body">{step.body}</div>
        {step.link && (
          <a className="btn ghost" href={step.link.href} target="_blank" rel="noreferrer">
            {step.link.label}
          </a>
        )}
        <div className="guide-dots" aria-hidden="true">
          {STEPS.map((_, j) => (
            <span key={j} data-on={j === i} />
          ))}
        </div>
        <div className="row">
          {i > 0 && (
            <button className="btn ghost" onClick={() => setI(i - 1)}>
              이전
            </button>
          )}
          {last ? (
            <Link className="btn" href="/settings" onClick={done}>
              시작하기 (설정에서 키 넣기)
            </Link>
          ) : (
            <button className="btn" onClick={() => setI(i + 1)}>
              다음
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function InstallBanner({ os, prompt, onClose }: { os: Platform; prompt: InstallEvent | null; onClose: () => void }) {
  return (
    <div className="card notice" role="note">
      <div className="notice-head">
        <b>홈 화면에 추가해 앱처럼 쓰세요</b>
        <button className="notice-x" aria-label="닫기" onClick={onClose}>
          ×
        </button>
      </div>
      {os === "ios" ? (
        <>
          <p className="muted">
            iPhone Safari는 사이트를 7일 동안 열지 않으면 저장된 노트와 사진을 지울 수 있습니다. 홈 화면에 추가해 앱으로 쓰면 이 문제가 없습니다.
          </p>
          <ol className="install-steps">
            <li>Safari 아래쪽(또는 위쪽)의 공유 버튼(□↑)을 누릅니다.</li>
            <li>목록에서 <b>홈 화면에 추가</b>를 누릅니다.</li>
            <li>홈 화면의 아이콘으로 열고 코드를 한 번 더 입력합니다.</li>
          </ol>
          <p className="muted">홈 화면 앱은 Safari와 저장 공간이 따로입니다. Safari에서 채점한 기록은 설정 → 백업으로 옮겨 주세요.</p>
        </>
      ) : prompt ? (
        <>
          <p className="muted">설치하면 홈 화면에서 바로 열 수 있고, 저장된 기록도 더 안전하게 유지됩니다.</p>
          <button
            className="btn"
            onClick={async () => {
              await prompt.prompt();
              await prompt.userChoice.catch(() => null);
              onClose();
            }}
          >
            앱 설치하기
          </button>
        </>
      ) : (
        <p className="muted">브라우저 메뉴(⋮)에서 <b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 누르면 홈 화면에서 바로 열 수 있습니다.</p>
      )}
    </div>
  );
}

function BackupBanner({ count, onClose }: { count: number; onClose: () => void }) {
  return (
    <div className="card notice" role="note">
      <div className="notice-head">
        <b>백업을 받아 두세요</b>
        <button className="notice-x" aria-label="3일 뒤에 다시 알림" onClick={onClose}>
          ×
        </button>
      </div>
      <p className="muted">
        마지막 백업 뒤로 노트 {count}개가 새로 생겼습니다. 기록은 이 기기에만 저장되므로, 기기 변경이나 브라우저 데이터 삭제에 대비해 백업 파일을 받아 두세요.
      </p>
      <Link className="btn ghost" href="/settings#backup" onClick={onClose}>
        설정에서 백업 받기
      </Link>
    </div>
  );
}

/** 앱 화면 위쪽 안내: 처음이면 가이드, 아니면 홈 화면 추가와 백업 알림 */
export default function Notices() {
  const [guide, setGuide] = useState(false);
  const [install, setInstall] = useState<Platform | null>(null);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [backup, setBackup] = useState(0);

  useEffect(() => {
    const check = () => setGuide(!guideDone());
    check();
    window.addEventListener(GUIDE_EVENT, check);

    const os = platform(navigator.userAgent);
    if (os !== "other" && !isStandalone() && !installDismissedRecently()) setInstall(os);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const times = getNotes().map((n) => Date.parse(n.createdAt));
    const last = lastBackupAt();
    if (shouldRemindBackup(times, last, backupSnoozeUntil())) setBackup(times.filter((t) => t > last).length);

    return () => {
      window.removeEventListener(GUIDE_EVENT, check);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  if (guide) return <Guide onClose={() => setGuide(false)} />;
  return (
    <>
      {install && (
        <InstallBanner
          os={install}
          prompt={prompt}
          onClose={() => {
            dismissInstall();
            setInstall(null);
          }}
        />
      )}
      {!install && backup > 0 && (
        <BackupBanner
          count={backup}
          onClose={() => {
            snoozeBackup();
            setBackup(0);
          }}
        />
      )}
    </>
  );
}
