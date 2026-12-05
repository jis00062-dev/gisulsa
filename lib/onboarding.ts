// 처음 사용 가이드, 홈 화면 추가 안내, 백업 알림의 상태 (모두 이 기기 localStorage)
const GUIDE = "gisulsa.guideDone";
const INSTALL = "gisulsa.installDismissedAt";
const BACKUP = "gisulsa.lastBackupAt";
const BACKUP_SNOOZE = "gisulsa.backupSnoozeUntil";
export const GUIDE_EVENT = "gisulsa:guide";

const DAY = 86_400_000;

function get(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function set(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}

export const guideDone = () => get(GUIDE) === "1";
export const finishGuide = () => set(GUIDE, "1");
/** 설정에서 "가이드 다시 보기" */
export function reopenGuide() {
  set(GUIDE, "0");
  window.dispatchEvent(new Event(GUIDE_EVENT));
}

export function installDismissedRecently(now = Date.now()): boolean {
  const t = Number(get(INSTALL));
  return t > 0 && now - t < 14 * DAY;
}
export const dismissInstall = () => set(INSTALL, String(Date.now()));

export const markBackedUp = () => set(BACKUP, String(Date.now()));
export const snoozeBackup = (days = 3) => set(BACKUP_SNOOZE, String(Date.now() + days * DAY));
export const lastBackupAt = () => Number(get(BACKUP)) || 0;
export const backupSnoozeUntil = () => Number(get(BACKUP_SNOOZE)) || 0;

/**
 * 백업을 권할지: 백업 이후 새 노트가 있고,
 * (새 노트가 5개 이상) 또는 (마지막 백업 또는 첫 새 노트 후 7일 이상)이면 권함. 미루기 기간에는 권하지 않음.
 */
export function shouldRemindBackup(noteTimes: number[], lastBackup: number, snoozeUntil: number, now = Date.now()): boolean {
  if (now < snoozeUntil) return false;
  const fresh = noteTimes.filter((t) => t > lastBackup);
  if (fresh.length === 0) return false;
  if (fresh.length >= 5) return true;
  const since = lastBackup || Math.min(...fresh);
  return now - since >= 7 * DAY;
}

export type Platform = "ios" | "android" | "other";

export function platform(ua: string): Platform {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua))) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

/** 홈 화면 앱으로 열렸는지 */
export function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
