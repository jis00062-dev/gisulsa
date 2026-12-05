// 이용약관·개인정보처리방침 공통 틀과 판매자 정보 자리표시.
// 판매 전에 [ ] 칸을 실제 정보로 바꾸고 전문가 검토를 받으세요.
export const SELLER = {
  name: "[판매자 상호]",
  ceo: "[대표자 이름]",
  bizNo: "[사업자등록번호]",
  mailOrderNo: "[통신판매업 신고번호]",
  contact: "dngus1415@naver.com",
  effective: "[시행일 YYYY-MM-DD]",
};


export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="legal">
      <a href="/login" className="muted">
        ← 처음으로
      </a>
      <h1>{title}</h1>
      {children}
      <p className="muted">
        {SELLER.name} · 대표 {SELLER.ceo} · 사업자등록번호 {SELLER.bizNo} · 통신판매업 {SELLER.mailOrderNo} · {SELLER.contact}
        <br />
        시행일: {SELLER.effective}
      </p>
    </main>
  );
}
