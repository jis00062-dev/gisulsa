"use client";

import { useState } from "react";

type Status = { id: string; devices: { id: string; info: string }[]; blocked: boolean; max: number };

// 판매자 전용: 코드별 기기 초기화와 차단. 비밀번호는 Vercel 환경 변수 ADMIN_PASSWORD.
export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: "status" | "reset" | "block" | "unblock") {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password, code, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(null);
        setMsg(data.error ?? "실패했어요.");
      } else {
        setStatus(data);
        if (action === "reset") setMsg("기기를 초기화했어요. 구매자가 새 기기에서 코드를 다시 입력하면 돼요.");
        if (action === "block") setMsg("코드를 차단했어요. 이 코드로는 더 이상 쓸 수 없어요.");
        if (action === "unblock") setMsg("차단을 풀었어요.");
      }
    } catch {
      setMsg("네트워크 오류예요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>판매자 관리</h1>
      <p className="muted">코드별로 쓰는 기기를 확인하고, 기기 변경 요청이 오면 초기화하세요. 코드를 공유한 게 확인되면 차단할 수 있어요.</p>
      <label htmlFor="pw">관리자 비밀번호</label>
      <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      <label htmlFor="code">접근 코드</label>
      <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" />
      <button className="btn" disabled={busy || !password || !code} onClick={() => run("status")}>
        조회
      </button>
      {msg && <p className="warn">{msg}</p>}
      {status && (
        <div className="card">
          <h2>
            기기 {status.devices.length}/{status.max}대 {status.blocked && <span className="warn">차단됨</span>}
          </h2>
          {status.devices.length === 0 && <p className="muted">아직 이 코드로 로그인한 기기가 없어요.</p>}
          <ul className="plain">
            {status.devices.map((d) => (
              <li key={d.id}>
                {d.info || "정보 없음"} <span className="muted">({d.id})</span>
              </li>
            ))}
          </ul>
          <div className="row">
            <button className="btn ghost" disabled={busy} onClick={() => run("reset")}>
              기기 초기화
            </button>
            <button className="btn ghost" disabled={busy} onClick={() => run(status.blocked ? "unblock" : "block")}>
              {status.blocked ? "차단 풀기" : "코드 차단"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
