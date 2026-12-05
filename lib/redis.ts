// Upstash Redis REST API를 fetch로 직접 호출 (패키지 없이).
// Vercel Marketplace에서 Upstash Redis를 연결하면 KV_REST_API_URL / KV_REST_API_TOKEN이 자동으로 들어와요.
function conf(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export function hasRedis(): boolean {
  return conf() !== null;
}

/** 명령 여러 개를 한 번에 실행하고 결과 배열을 돌려줌 */
export async function redis(...cmds: (string | number)[][]): Promise<unknown[]> {
  const c = conf();
  if (!c) throw new Error("Redis가 연결되지 않았어요.");
  const res = await fetch(`${c.url}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${c.token}`, "content-type": "application/json" },
    body: JSON.stringify(cmds.map((x) => x.map(String))),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis 오류 ${res.status}`);
  const data = (await res.json()) as { result?: unknown; error?: string }[];
  return data.map((d) => {
    if (d.error) throw new Error(d.error);
    return d.result;
  });
}
