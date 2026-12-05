"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icon = (d: string) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const TABS = [
  { href: "/", label: "채점", d: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" },
  { href: "/notes", label: "내 노트", d: "M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4" },
  { href: "/quiz", label: "복습", d: "M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2" },
  { href: "/settings", label: "설정", d: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
];

export default function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="메뉴">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}>
          {icon(t.d)}
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
