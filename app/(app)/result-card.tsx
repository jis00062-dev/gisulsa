import type { GradeResult } from "@/lib/prompt";

export default function ResultCard({ result }: { result: GradeResult }) {
  return (
    <>
      <div className="card" style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        <span className="score">{result.score}</span>
        <span className="muted" style={{ fontSize: 16 }}>/ 25점</span>
      </div>
      {result.strengths.length > 0 && (
        <div className="card">
          <h2>강점</h2>
          <ul className="plain">{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {result.improvements.length > 0 && (
        <div className="card">
          <h2>보완점</h2>
          <ul className="plain">{result.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {result.keyNumbers.length > 0 && (
        <div className="card">
          <h2>핵심 숫자</h2>
          <div className="chips">
            {result.keyNumbers.map((k, i) => (
              <span key={i} className="chip">{k.value}{k.unit}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
