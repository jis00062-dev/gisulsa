"use client";

import { useEffect, useState } from "react";
import { PROVIDERS } from "@/lib/llm";
import { deleteNote, getNotes, editKeyNumber, toggleExcluded, toggleStar, type Note } from "@/lib/store";
import ResultCard from "../result-card";
import NotePhotos from "./note-photos";
import FollowUp from "../followup";

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setNotes(getNotes()), []);

  function remove(n: Note) {
    if (
      !confirm(
        "이 노트를 지울까요? 사진과 복습 문제도 함께 지워지고 되돌릴 수 없어요.",
      )
    )
      return;
    deleteNote(n.id);
    setNotes(getNotes());
    if (open === n.id) setOpen(null);
  }

  return (
    <main>
      <h1>내 노트</h1>
      {notes.length === 0 && (
        <p className="muted">아직 채점한 문제가 없어요.</p>
      )}
      {notes.map((n) => (
        <div key={n.id} className="card">
          <div className="note-head">
            <button
              onClick={() => setOpen(open === n.id ? null : n.id)}
              style={{
                all: "unset",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 6,
                flex: 1,
                minWidth: 0,
              }}
              aria-expanded={open === n.id}
            >
              <span className="muted">
                {new Date(n.createdAt).toLocaleDateString("ko-KR")} ·{" "}
                {PROVIDERS[n.provider].label} · {(n.result.max ?? 25) === 10 ? "단답형" : "서술형"} · {n.result.score}/{n.result.max ?? 25}점
              </span>
              <span style={{ fontWeight: 500, lineHeight: 1.5 }}>
                {n.question}
              </span>
            </button>
            <button
              className="note-del"
              aria-label="이 노트 삭제"
              onClick={() => remove(n)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              </svg>
            </button>
          </div>
          {open === n.id && (
            <>
              {n.photoIds && n.photoIds.length > 0 && (
                <NotePhotos ids={n.photoIds} />
              )}
              <ResultCard
                result={n.result}
                by={PROVIDERS[n.provider].label}
                excluded={n.excluded}
                onToggleNumber={(i) => {
                  toggleExcluded(n.id, i);
                  setNotes(getNotes());
                }}
                onEditNumber={(i, kn) => {
                  editKeyNumber(n.id, i, kn);
                  setNotes(getNotes());
                }}
                excludedConcepts={n.excludedConcepts}
                onToggleConcept={(i) => {
                  toggleExcluded(n.id, i, "concept");
                  setNotes(getNotes());
                }}
                starred={n.starred}
                starredConcepts={n.starredConcepts}
                onStar={(i, kind) => {
                  toggleStar(n.id, i, kind);
                  setNotes(getNotes());
                }}
              />
              <FollowUp note={n} onChange={() => setNotes(getNotes())} />
              <button className="btn ghost" onClick={() => remove(n)}>
                이 노트 삭제
              </button>
            </>
          )}
        </div>
      ))}
    </main>
  );
}
