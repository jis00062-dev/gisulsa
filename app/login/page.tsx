export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main style={{ minHeight: "100dvh", justifyContent: "center", paddingBottom: 32 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}>기술사 채점 노트</div>
      <h1 style={{ fontSize: 28, lineHeight: 1.35 }}>
        내 LLM으로 채점하고
        <br />
        숫자로 복습하기
      </h1>
      <p className="muted" style={{ fontSize: 15 }}>
        구매 시 받은 접근 코드를 입력하세요. 이 기기에서 로그인이 유지됩니다.
      </p>
      <form method="post" action="/api/login" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <label htmlFor="code">접근 코드</label>
        <input id="code" name="code" placeholder="PE-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" required />
        {error === "config" && <p className="warn">아직 판매 코드가 설정되지 않았어요. 판매자에게 문의해 주세요.</p>}
        {error && error !== "config" && <p className="warn">코드가 맞지 않아요. 다시 확인해 주세요.</p>}
        <button className="btn" type="submit">
          시작하기
        </button>
      </form>
    </main>
  );
}
