import type { GradeResult } from "@/lib/prompt";

// 기술사 합격 기준(평균 60점)을 25점 만점으로 환산하면 15점.
export function grade(score: number): { label: string; tone: "good" | "ok" | "low" } {
  if (score >= 18) return { label: "우수", tone: "good" };
  if (score >= 15) return { label: "합격권", tone: "ok" };
  return { label: "보완 필요", tone: "low" };
}

function Gauge({ score }: { score: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, score / 25));
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`25점 만점에 ${score}점`}>
      <circle cx="56" cy="56" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
      <circle
        cx="56"
        cy="56"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${c * ratio} ${c}`}
        transform="rotate(-90 56 56)"
      />
      <text x="56" y="56" textAnchor="middle" dominantBaseline="central" fontSize="30" fontWeight="700" fill="var(--ink)">
        {score}
      </text>
      <text x="56" y="82" textAnchor="middle" fontSize="12" fill="var(--sub)">
        / 25
      </text>
    </svg>
  );
}

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5 9-11" />
  </svg>
);
const Up = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);

export default function ResultCard({ result }: { result: GradeResult }) {
  const g = grade(result.score);
  return (
    <>
      <div className="card score-card">
        <Gauge score={result.score} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className={`badge ${g.tone}`}>{g.label}</span>
          <span className="muted">합격 기준 15점 (60%)</span>
          <span className="muted">
            잘한 점 {result.strengths.length} · 보완점 {result.improvements.length} · 핵심 숫자 {result.keyNumbers.length}
          </span>
        </div>
      </div>
      {result.strengths.length > 0 && (
        <div className="card point good">
          <h2>
            <Check /> 잘한 점
          </h2>
          <ul className="plain">{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {result.improvements.length > 0 && (
        <div className="card point low">
          <h2>
            <Up /> 보완점
          </h2>
          <ul className="plain">{result.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {result.keyNumbers.length > 0 && (
        <div className="card">
          <h2>꼭 외울 숫자</h2>
          <div className="numbers">
            {result.keyNumbers.map((k, i) => (
              <div key={i} className="number">
                <strong>
                  {k.value}
                  <small>{k.unit}</small>
                </strong>
                <span>{k.sentence}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {result.transcript && (
        <details className="card">
          <summary style={{ fontWeight: 700, cursor: "pointer" }}>LLM이 읽은 내 답안</summary>
          <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{result.transcript}</p>
        </details>
      )}
    </>
  );
}
