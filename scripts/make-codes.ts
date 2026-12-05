// 판매 코드 만들기: CODE_SECRET=... node --experimental-strip-types scripts/make-codes.ts 1 1000 > codes.csv
// 같은 CODE_SECRET과 일련번호면 언제 만들어도 같은 코드가 나와요. 코드 파일은 저장소에 올리지 마세요.
import { makeCode } from "../lib/codes.ts";

const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? 1000);
const secret = process.env.CODE_SECRET;
if (!secret) {
  console.error("CODE_SECRET 환경 변수를 넣어 주세요.");
  process.exit(1);
}
console.log("번호,코드");
for (let n = from; n <= to; n++) console.log(`${n},${makeCode(n, secret)}`);
