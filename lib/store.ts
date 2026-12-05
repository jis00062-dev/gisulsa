"use client";

import type { GradeResult, KeyNumber, QType } from "./prompt";
import type { Provider } from "./llm";
import { DEFAULT_MODELS } from "./llm";
import { isComplexFormula, isHardToType } from "./prompt";
import { deletePhoto, getPhoto, savePhoto } from "./images";

// 노트와 설정은 구매자 기기(localStorage)에만 저장. 서버에는 아무것도 저장하지 않음.

export type Followup = { q: string; a: string; at: string };

export type Note = {
  id: string;
  createdAt: string;
  field: string;
  question: string;
  /** 예전 노트(직접 입력)만 있음. 새 노트는 transcript 사용 */
  answer?: string;
  /** IndexedDB에 저장된 답안 사진 id */
  photoIds?: string[];
  provider: Provider;
  result: GradeResult;
  /** 빈칸 복습에서 뺀 핵심 숫자 (result.keyNumbers의 위치) */
  excluded?: number[];
  /** 복습에서 뺀 주요 개념 (result.concepts의 위치) */
  excludedConcepts?: number[];
  /** 별표(중요)한 핵심 숫자 위치 */
  starred?: number[];
  /** 별표(중요)한 주요 개념 위치 */
  starredConcepts?: number[];
  /** 결과를 보고 AI에게 한 추가 질문과 답변 */
  followups?: Followup[];
  /** 빈칸 id → 틀린 횟수 */
  misses: Record<number, number>;
  lastQuizAt?: string;
};

export type Settings = {
  provider: Provider;
  field: string;
  apiKey: string;
  model: string;
};

const NOTES = "gisulsa.notes";
const SETTINGS = "gisulsa.settings";
const DRAFT = "gisulsa.draft";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getSettings(): Settings {
  const s = read<Partial<Settings>>(SETTINGS, {});
  const provider = s.provider ?? "gemini";
  return { provider, field: s.field ?? "", apiKey: s.apiKey ?? "", model: s.model || DEFAULT_MODELS[provider] };
}

export function saveSettings(s: Settings) {
  write(SETTINGS, s);
}

export function getNotes(): Note[] {
  return read<Note[]>(NOTES, []);
}

export function addNote(n: Omit<Note, "id" | "createdAt" | "misses">): Note {
  const note: Note = { ...n, id: crypto.randomUUID(), createdAt: new Date().toISOString(), misses: {} };
  write(NOTES, [note, ...getNotes()]);
  return note;
}

export function updateNote(note: Note) {
  write(
    NOTES,
    getNotes().map((n) => (n.id === note.id ? note : n)),
  );
}

export function deleteNote(id: string) {
  for (const pid of getNotes().find((n) => n.id === id)?.photoIds ?? []) void deletePhoto(pid).catch(() => {});
  write(
    NOTES,
    getNotes().filter((n) => n.id !== id),
  );
}

/** 추가 질문과 답변을 노트에 붙여 저장. 바뀐 노트를 돌려줌. */
export function addFollowup(noteId: string, q: string, a: string): Note | undefined {
  let out: Note | undefined;
  write(
    NOTES,
    getNotes().map((n) => (n.id === noteId ? (out = { ...n, followups: [...(n.followups ?? []), { q, a, at: new Date().toISOString() }] }) : n)),
  );
  return out;
}

/** 많이 틀렸고 오래 안 푼 노트부터. */
export function reviewOrder(notes: Note[]): Note[] {
  const score = (n: Note) => {
    const miss = Object.values(n.misses).reduce((a, b) => a + b, 0);
    const days = n.lastQuizAt ? (Date.now() - Date.parse(n.lastQuizAt)) / 86_400_000 : 30;
    return miss * 2 + days;
  };
  return [...notes].filter((n) => quizNumbers(n).length + quizConcepts(n).length > 0).sort((a, b) => score(b) - score(a));
}

export type Draft = { question: string; answer: string; qtype?: QType };

export function getDraft(): Draft {
  return read<Draft>(DRAFT, { question: "", answer: "" });
}

export function saveDraft(d: Draft) {
  write(DRAFT, d);
}

/** 브라우저가 저장 공간을 정리할 때 지우지 않도록 요청 (지원하는 브라우저만). */
export async function requestPersist(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export type Backup = { app: "gisulsa"; version: 1; exportedAt: string; notes: Note[]; photos?: Record<string, string> };

export async function exportBackup(): Promise<string> {
  const notes = getNotes();
  const photos: Record<string, string> = {};
  for (const pid of notes.flatMap((n) => n.photoIds ?? [])) {
    const p = await getPhoto(pid).catch(() => undefined);
    if (p) photos[pid] = p;
  }
  const b: Backup = { app: "gisulsa", version: 1, exportedAt: new Date().toISOString(), notes, photos };
  return JSON.stringify(b);
}

/** 백업 파일의 노트를 합칩니다. 같은 id는 건너뜀. 추가된 개수를 돌려줌. */
export async function importBackup(json: string): Promise<number> {
  const b = JSON.parse(json) as Partial<Backup>;
  if (b.app !== "gisulsa" || !Array.isArray(b.notes)) throw new Error("백업 파일이 아니에요.");
  const have = getNotes();
  const ids = new Set(have.map((n) => n.id));
  const added = b.notes.filter((n) => n && typeof n.id === "string" && n.result && !ids.has(n.id));
  // 사진은 새 id로 저장하고 노트가 새 id를 가리키게 함
  for (const n of added) {
    const newIds: string[] = [];
    for (const pid of n.photoIds ?? []) {
      const data = b.photos?.[pid];
      if (data && data.startsWith("data:image/")) newIds.push(await savePhoto(data));
    }
    n.photoIds = newIds;
  }
  write(
    NOTES,
    [...have, ...added].sort((x, y) => y.createdAt.localeCompare(x.createdAt)),
  );
  return added.length;
}

/** 빈칸 복습에 쓸 숫자 (X로 뺀 것 제외). onlyStarred면 별표한 것만. */
export function quizNumbers(n: Note, onlyStarred = false) {
  const ex = new Set(n.excluded ?? []);
  const star = new Set(n.starred ?? []);
  return n.result.keyNumbers.filter((_, i) => !ex.has(i) && (!onlyStarred || star.has(i)));
}

/** 복습에 쓸 주요 개념 (원래 위치 i와 함께, X로 뺀 것 제외). onlyStarred면 별표한 것만. */
export function quizConcepts(n: Note, onlyStarred = false) {
  const ex = new Set(n.excludedConcepts ?? []);
  const star = new Set(n.starredConcepts ?? []);
  return (n.result.concepts ?? [])
    .map((c, i) => ({ ...c, i }))
    .filter((c) => !ex.has(c.i) && (!onlyStarred || star.has(c.i)) && !isHardToType(c.answer) && !isComplexFormula(c.answer));
}

/** 복습할 거리(숫자+개념) 개수 */
export function quizCount(n: Note, onlyStarred = false): number {
  return quizNumbers(n, onlyStarred).length + quizConcepts(n, onlyStarred).length;
}

/** 무작위로 섞기 (Fisher–Yates) */
export function shuffle<T>(list: T[], rand = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 핵심 숫자(kind "number") 또는 주요 개념(kind "concept")에 별표(중요)를 달거나 뗌. */
export function toggleStar(noteId: string, index: number, kind: "number" | "concept" = "number"): Note | undefined {
  const note = getNotes().find((n) => n.id === noteId);
  if (!note) return;
  const field = kind === "number" ? "starred" : "starredConcepts";
  const st = new Set(note[field] ?? []);
  if (st.has(index)) st.delete(index);
  else st.add(index);
  const next = { ...note, [field]: [...st].sort((a, b) => a - b) };
  updateNote(next);
  return next;
}

/** 꼭 외울 숫자 하나를 고침 (AI가 잘못 읽은 경우). 숫자 빈칸 기록은 다시 시작, 개념 기록은 유지. */
export function editKeyNumber(noteId: string, index: number, kn: KeyNumber): Note | undefined {
  const note = getNotes().find((n) => n.id === noteId);
  if (!note || !note.result.keyNumbers[index]) return;
  const keyNumbers = note.result.keyNumbers.map((k, i) => (i === index ? kn : k));
  const misses = Object.fromEntries(Object.entries(note.misses).filter(([k]) => Number(k) >= 1000));
  const next = { ...note, result: { ...note.result, keyNumbers }, misses };
  updateNote(next);
  return next;
}

/** 핵심 숫자(kind "number") 또는 주요 개념(kind "concept")을 복습에서 빼거나 다시 넣음. */
export function toggleExcluded(noteId: string, index: number, kind: "number" | "concept" = "number"): Note | undefined {
  const note = getNotes().find((n) => n.id === noteId);
  if (!note) return;
  const field = kind === "number" ? "excluded" : "excludedConcepts";
  const ex = new Set(note[field] ?? []);
  if (ex.has(index)) ex.delete(index);
  else ex.add(index);
  const next = { ...note, [field]: [...ex].sort((a, b) => a - b), misses: kind === "number" ? {} : note.misses };
  updateNote(next);
  return next;
}
