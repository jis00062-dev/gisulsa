"use client";

// 홈 화면 설치(바로가기) 버튼용. 브라우저가 보내는 설치 이벤트를 한 곳에 보관해
// 상단 안내와 설정 화면 버튼이 함께 씁니다. (Android Chrome 등만 지원, iPhone Safari는 지원하지 않음)

export type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallEvent | null = null;
let started = false;
const subs = new Set<(e: InstallEvent | null) => void>();

function emit() {
  for (const f of subs) f(deferred);
}

/** 설치 이벤트를 받기 시작하고, 바뀔 때마다 알려 줌. 해제 함수를 돌려줌. */
export function onInstallPrompt(f: (e: InstallEvent | null) => void): () => void {
  if (!started && typeof window !== "undefined") {
    started = true;
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferred = e as InstallEvent;
      emit();
    });
    window.addEventListener("appinstalled", () => {
      deferred = null;
      emit();
    });
  }
  subs.add(f);
  f(deferred);
  return () => void subs.delete(f);
}

/** 설치 창을 띄움. 설치했으면 true. 한 번 쓴 이벤트는 다시 못 씀. */
export async function runInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null;
  await e.prompt();
  const choice = await e.userChoice.catch(() => null);
  emit();
  return choice?.outcome === "accepted";
}
