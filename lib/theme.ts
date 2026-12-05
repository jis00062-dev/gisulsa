"use client";

// 화면 색상 설정. 이 폰에만 저장.
export type Theme = { accent: string; dark: boolean };

export const PRESETS: { name: string; color: string }[] = [
  { name: "파랑", color: "#2156D9" },
  { name: "초록", color: "#15803D" },
  { name: "보라", color: "#6D28D9" },
  { name: "주황", color: "#C2410C" },
  { name: "분홍", color: "#BE185D" },
  { name: "먹색", color: "#1F2937" },
];

export const DEFAULT_THEME: Theme = { accent: "#2156D9", dark: false };
export const THEME_KEY = "gisulsa.theme";

export function getTheme(): Theme {
  try {
    const t = JSON.parse(localStorage.getItem(THEME_KEY) || "{}") as Partial<Theme>;
    return { accent: /^#[0-9a-f]{6}$/i.test(t.accent ?? "") ? t.accent! : DEFAULT_THEME.accent, dark: !!t.dark };
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(t: Theme) {
  const root = document.documentElement;
  root.style.setProperty("--accent", t.accent);
  root.dataset.theme = t.dark ? "dark" : "light";
}

export function saveTheme(t: Theme) {
  localStorage.setItem(THEME_KEY, JSON.stringify(t));
  applyTheme(t);
}

/** 첫 화면이 기본 색으로 번쩍이지 않게 <head>에서 바로 실행하는 코드. */
export const THEME_BOOT = `try{var t=JSON.parse(localStorage.getItem("${THEME_KEY}")||"{}");if(/^#[0-9a-f]{6}$/i.test(t.accent||""))document.documentElement.style.setProperty("--accent",t.accent);document.documentElement.dataset.theme=t.dark?"dark":"light"}catch(e){}`;
