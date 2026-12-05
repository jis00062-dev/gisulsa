// 스캐너 앱처럼 보정: 그림자·조명 얼룩을 없애고, 종이는 하얗게, 글씨는 진하게.
// 순수 함수라 테스트 가능 (브라우저 캔버스 없이도 동작).

/** RGBA → 회색 */
export function toGray(rgba: Uint8ClampedArray): Float32Array {
  const g = new Float32Array(rgba.length / 4);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
  return g;
}

/** 적분 영상으로 만든 큰 박스 블러 = 배경(종이 + 조명) 추정 */
export function boxBlur(g: Float32Array, w: number, h: number, r: number): Float32Array {
  const W = w + 1;
  const sum = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += g[y * w + x];
      sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const s = sum[y1 * W + x1] - sum[y0 * W + x1] - sum[y1 * W + x0] + sum[y0 * W + x0];
      out[y * w + x] = s / ((x1 - x0) * (y1 - y0));
    }
  }
  return out;
}

/**
 * 회색 영상을 스캔본처럼 바꿉니다.
 * 1) 픽셀 / 배경 → 조명 얼룩 제거  2) 하위·상위 분위수로 대비 늘리기  3) 감마로 글씨 진하게
 */
export function scanGray(g: Float32Array, w: number, h: number): Uint8ClampedArray {
  const r = Math.max(8, Math.round(Math.max(w, h) / 24));
  const bg = boxBlur(g, w, h, r);
  const norm = new Float32Array(g.length);
  for (let i = 0; i < g.length; i++) norm[i] = Math.min(1, g[i] / Math.max(1, bg[i]));

  // 분위수 (히스토그램 256칸)
  const hist = new Uint32Array(256);
  for (const v of norm) hist[Math.round(v * 255)]++;
  const pick = (q: number) => {
    let acc = 0;
    const target = q * norm.length;
    for (let i = 0; i < 256; i++) if ((acc += hist[i]) >= target) return i / 255;
    return 1;
  };
  const lo = pick(0.01);
  const hi = Math.max(lo + 0.05, pick(0.6)); // 종이가 대부분이라 60% 지점부터는 하얗게

  const out = new Uint8ClampedArray(g.length);
  for (let i = 0; i < g.length; i++) {
    const t = Math.min(1, Math.max(0, (norm[i] - lo) / (hi - lo)));
    out[i] = Math.round(Math.pow(t, 1.6) * 255);
  }
  return out;
}

/** 브라우저: data URL 사진 → 스캔 보정한 JPEG data URL */
export async function scanDataUrl(dataUrl: string, quality = 0.85): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const out = scanGray(toGray(data.data), canvas.width, canvas.height);
  for (let i = 0, j = 0; j < out.length; i += 4, j++) {
    data.data[i] = data.data[i + 1] = data.data[i + 2] = out[j];
    data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL("image/jpeg", quality);
}
