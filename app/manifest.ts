import type { MetadataRoute } from "next";

// 홈 화면에 추가하면 앱처럼 열리고, 브라우저가 저장 데이터를 더 오래 유지함.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pocket Teacher",
    short_name: "Pocket Teacher",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F7F9",
    theme_color: "#0F1A33",
    lang: "ko",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
