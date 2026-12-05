import ResultCard from "../(app)/result-card";
import type { GradeResult } from "@/lib/prompt";
import { maxDevices } from "@/lib/access";

const SAMPLE: GradeResult = {
  score: 17,
  max: 25,
  strengths: ["필터재의 역할(파이핑 방지, 배수)을 구분해 정확히 제시", "입도 조건을 도해와 함께 설명해 이해가 쉬움"],
  improvements: ["세립분 함량 기준이 빠짐", "시공 시 품질관리(다짐, 분리 방지) 내용을 보완하면 좋음"],
  keyNumbers: [
    { value: "4~5", unit: "배", sentence: "필터재의 D15는 기초 흙 D85의 4~5배 이하로 하여 파이핑을 막는다." },
    { value: "5", unit: "%", sentence: "필터재의 세립분(No.200체 통과량)은 5% 이하로 한다." },
  ],
  concepts: [
    { question: "필터재가 막아야 하는 흙 입자의 유실 현상은?", answer: "파이핑" },
    { question: "필터재의 두 가지 주요 역할은?", answer: "입자 유실 방지, 배수" },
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
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="landing">
      <section className="hero">
        <span className="eyebrow">Pocket Teacher · 기술사 답안 채점</span>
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
          <div className="demo-q">문제 · 댐의 필터재의 조건과 역할에 대하여 서술하시오.</div>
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
