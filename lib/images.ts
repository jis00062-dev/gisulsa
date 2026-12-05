"use client";

// 답안 사진: 폰의 IndexedDB에만 저장 (localStorage는 용량이 작아서).

const DB = "gisulsa";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** data URL(image/jpeg base64)을 저장하고 id를 돌려줌. */
export async function savePhoto(dataUrl: string): Promise<string> {
  const id = crypto.randomUUID();
  await tx("readwrite", (s) => s.put(dataUrl, id));
  return id;
}

export async function getPhoto(id: string): Promise<string | undefined> {
  return tx<string | undefined>("readonly", (s) => s.get(id) as IDBRequest<string | undefined>);
}

export async function deletePhoto(id: string): Promise<void> {
  await tx("readwrite", (s) => s.delete(id));
}

/**
 * 폰 카메라 사진(수 MB)을 긴 변 1600px JPEG로 줄임.
 * 필기 글씨가 읽힐 정도는 유지하면서 서버 전송 한도(약 4MB) 안에 여러 장이 들어가게.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}
