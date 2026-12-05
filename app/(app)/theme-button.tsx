"use client";

import { useEffect, useState } from "react";
import { DEFAULT_THEME, getTheme, PRESETS, saveTheme, type Theme } from "@/lib/theme";

export default function ThemeButton() {
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<Theme>(DEFAULT_THEME);
  useEffect(() => setT(getTheme()), []);

  const update = (next: Theme) => {
    setT(next);
    saveTheme(next);
  };

  return (
    <>
      <button className="gear" aria-label="화면 색상 설정" onClick={() => setOpen(true)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      </button>
      {open && (
        <div className="sheet-bg" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="화면 색상 설정" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: 18 }}>화면 색상</h2>
              <button className="close" aria-label="닫기" onClick={() => setOpen(false)}>×</button>
            </div>
            <div className="swatches">
              {PRESETS.map((p) => (
                <button
                  key={p.color}
                  className="swatch"
                  aria-pressed={t.accent.toLowerCase() === p.color.toLowerCase()}
                  onClick={() => update({ ...t, accent: p.color })}
                >
                  <span style={{ background: p.color }} />
                  {p.name}
                </button>
              ))}
            </div>
            <label className="pick">
              직접 고르기
              <input type="color" value={t.accent} onChange={(e) => update({ ...t, accent: e.target.value })} />
            </label>
            <label className="pick">
              어두운 화면
              <input type="checkbox" checked={t.dark} onChange={(e) => update({ ...t, dark: e.target.checked })} />
            </label>
            <button className="btn ghost" onClick={() => update(DEFAULT_THEME)}>기본 색으로</button>
          </div>
        </div>
      )}
    </>
  );
}
