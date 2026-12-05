// 이용약관·개인정보처리방침 공통 틀과 운영자 정보.
// 운영자 정보. 사업자 등록 후에는 상호·사업자등록번호·통신판매업 신고번호를 추가하세요.
export const SELLER = {
  contact: "pocketteacher1@gmail.com",
  effective: "2026-12-05",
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
        운영자 문의: {SELLER.contact}
        <br />
        시행일: {SELLER.effective}
      </p>
    </main>
  );
}
