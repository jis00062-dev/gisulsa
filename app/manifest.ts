import type { MetadataRoute } from "next";

// 홈 화면에 추가하면 앱처럼 열리고, 브라우저가 저장 데이터를 더 오래 유지함.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "기술사 채점 노트",
    short_name: "채점노트",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F7F9",
    theme_color: "#2156D9",
    lang: "ko",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
