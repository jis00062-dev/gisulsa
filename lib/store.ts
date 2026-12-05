"use client";

import type { GradeResult } from "./prompt";
import type { Provider } from "./llm";
import { DEFAULT_MODELS } from "./llm";

// MVP: 구매자 기기(localStorage)에만 저장. 다음 단계에서 Supabase로 옮김.

export type Note = {
  id: string;
  createdAt: string;
  field: string;
  question: string;
  answer: string;
  provider: Provider;
  result: GradeResult;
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
  write(
    NOTES,
    getNotes().filter((n) => n.id !== id),
  );
}

/** 많이 틀렸고 오래 안 푼 노트부터. */
export function reviewOrder(notes: Note[]): Note[] {
  const score = (n: Note) => {
    const miss = Object.values(n.misses).reduce((a, b) => a + b, 0);
    const days = n.lastQuizAt ? (Date.now() - Date.parse(n.lastQuizAt)) / 86_400_000 : 30;
    return miss * 2 + days;
  };
  return [...notes].filter((n) => n.result.keyNumbers.length > 0).sort((a, b) => score(b) - score(a));
}

export type Draft = { question: string; answer: string };

export function getDraft(): Draft {
  return read<Draft>(DRAFT, { question: "", answer: "" });
}

export function saveDraft(d: Draft) {
  write(DRAFT, d);
}
