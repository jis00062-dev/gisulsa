# gisulsa — 기술사 채점 노트

기술사 수험생이 **본인의 ChatGPT 또는 Gemini API 키**로 답안을 자동 채점받고,
채점한 문제의 핵심 숫자를 **빈칸 퀴즈**로 복습하는 모바일 우선 웹앱입니다.

## 흐름
1. 구매자가 받은 접근 코드로 로그인
2. 설정에서 ChatGPT 또는 Gemini 선택, API 키 한 번 등록 (키는 기기에만 저장)
3. 문제 입력 + 손으로 쓴 답안 사진 촬영(최대 4장) → [채점하기] 한 번 → 점수·강점·보완점·핵심 숫자 자동 저장
5. 오른쪽 위 톱니바퀴: 화면 색상(프리셋, 직접 고르기, 어두운 화면)
4. 숫자 복습: 핵심 숫자가 빈칸으로 출제, 많이 틀린 문제부터

## 실행
```bash
cp .env.example .env.local   # ACCESS_CODES, ACCESS_SECRET 설정
npm install
npm run dev                  # http://localhost:3000
npm test                     # 채점 결과 파싱, 빈칸 생성 테스트
```

## 구조
- `app/login`, `app/api/login`: 접근 코드 로그인 (서명 쿠키, 코드는 환경 변수 `ACCESS_CODES`)
- `app/api/grade`: 로그인한 사용자의 요청만 받아 LLM API에 전달 (키는 저장하지 않음)
- `app/(app)`: 채점, 숫자 복습, 내 노트, 설정 화면
- `lib/prompt.ts`: 채점 프롬프트와 결과 JSON 파싱
- `lib/quiz.ts`: 핵심 숫자 → 빈칸 문장
- `lib/store.ts`: 노트·설정을 구매자 폰(localStorage)에만 저장, 백업 파일 받기·복원

## 데이터 원칙
채점한 문제, 노트, 답안 사진(IndexedDB), API 키는 모두 구매자 폰에만 저장합니다. 서버는 접근 코드 확인과 LLM 전달만 하고 아무것도 저장하지 않습니다.

## 문서
- [기획 요약](docs/plan.md) · [채점 프롬프트 초안](prompts/grading-prompt.md)
