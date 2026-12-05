import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "기술사 채점 노트",
  description: "내 LLM으로 기술사 답안을 채점하고 숫자 빈칸으로 복습",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F6F7F9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
