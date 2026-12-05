import ResultCard from "../(app)/result-card";
import type { GradeResult } from "@/lib/prompt";
import { maxDevices } from "@/lib/access";

const SAMPLE: GradeResult = {
  score: 19,
  strengths: ["공시체 규격(지름·높이)과 재령 기준을 정확히 제시", "서론-본론-결론 구성이 명확함"],
  improvements: ["양생 온도 허용 범위(±2℃)가 빠짐", "도해 1개를 넣으면 가독성이 좋아짐"],
  keyNumbers: [
    { value: "150", unit: "mm", sentence: "원주형 공시체는 지름 150mm를 표준으로 한다." },
    { value: "28", unit: "일", sentence: "재령 28일 강도를 기준으로 한다." },
  ],
  concepts: [
    { question: "콘크리트 압축강도 시험의 표준 양생 방법은?", answer: "수중양생" },
    { question: "압축강도 판정의 기준이 되는 재령은?", answer: "표준 재령(28일)" },
  ],
  transcript: "",
};

const ERRORS: Record<string, string> = {
  "1": "코드가 맞지 않아요. 다시 확인해 주세요.",
  config: "아직 판매 코드가 설정되지 않았어요. 판매자에게 문의해 주세요.",
  consent: "이용약관과 개인정보처리방침에 동의해야 시작할 수 있어요.",
  full: "이 코드는 이미 다른 기기에서 쓰고 있어요. 기기를 바꿨다면 판매자에게 초기화를 요청하세요.",
  device: "이 기기의 로그인이 해제됐어요. 코드를 다시 입력해 주세요.",
  blocked: "사용이 중지된 코드예요. 판매자에게 문의해 주세요.",
  rate: "시도가 너무 많아요. 1시간 뒤에 다시 해 주세요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="landing">
      <section className="hero">
        <span className="eyebrow">기술사 채점 노트</span>
        <h1>
          손으로 쓴 답안,
          <br />
          사진 한 장으로 채점
        </h1>
        <p>답안지를 찍으면 내 Gemini나 ChatGPT가 단답형 10점, 서술형 25점 만점으로 채점해요. 꼭 외울 숫자는 빈칸 퀴즈로 다시 나와요.</p>
        <a className="btn" href="#start">
          코드로 시작하기
        </a>
      </section>

      <section className="steps" aria-label="사용 방법">
        <div className="step">
          <b>1</b>
          <span>문제를 적고</span>
        </div>
        <div className="step">
          <b>2</b>
          <span>답안지를 찍으면</span>
        </div>
        <div className="step">
          <b>3</b>
          <span>채점·복습까지 자동</span>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 className="section-title">채점 결과 예시</h2>
        <div className="demo">
          <div className="demo-q">문제 · 콘크리트 압축강도 시험의 공시체 규격과 양생 조건을 설명하시오.</div>
          <ResultCard result={SAMPLE} by="Gemini" />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 className="section-title">이런 점이 달라요</h2>
        <ul className="feature-list">
          <li>
            <b>내 LLM으로 채점</b>
            <span>Gemini 무료 키나 ChatGPT 키를 한 번만 등록하면 돼요. 추가 구독료가 없어요.</span>
          </li>
          <li>
            <b>숫자 빈칸 복습</b>
            <span>기준값·규격·연도 같은 숫자만 골라 빈칸으로 내고, 틀린 문제부터 다시 보여줘요.</span>
          </li>
          <li>
            <b>내 폰에만 저장</b>
            <span>답안 사진과 채점 기록은 서버에 올라가지 않고 내 폰에만 남아요. 백업 파일로 옮길 수 있어요.</span>
          </li>
        </ul>
      </section>

      <section id="start" className="card start">
        <h2 style={{ fontSize: 18 }}>접근 코드로 시작하기</h2>
        <p className="muted">구매 시 받은 코드를 입력하세요. 이 기기에서 로그인이 유지돼요.</p>
        <form method="post" action="/api/login" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label htmlFor="code">접근 코드</label>
          <input id="code" name="code" placeholder="XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" required />
          <label className="agree">
            <input type="checkbox" name="agree_terms" required />
            <span>
              <a href="/terms" target="_blank">이용약관</a>에 동의해요 (필수)
            </span>
          </label>
          <label className="agree">
            <input type="checkbox" name="agree_privacy" required />
            <span>
              <a href="/privacy" target="_blank">개인정보처리방침</a>에 동의해요 (필수)
            </span>
          </label>
          {error && <p className="warn">{ERRORS[error] ?? ERRORS["1"]}</p>}
          <button className="btn" type="submit">
            시작하기
          </button>
        </form>
        <p className="muted">코드 1개당 최대 {maxDevices()}대의 기기에서 이용할 수 있습니다. 기기를 변경한 경우 판매자에게 초기화를 요청하시기 바랍니다.</p>
      </section>
      <footer className="legal-links">
        <a href="/terms">이용약관</a> · <a href="/privacy">개인정보처리방침</a>
      </footer>
    </main>
  );
}
