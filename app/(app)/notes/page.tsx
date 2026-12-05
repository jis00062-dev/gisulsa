"use client";

import { useEffect, useState } from "react";
import { PROVIDERS } from "@/lib/llm";
import { deleteNote, getNotes, toggleExcluded, type Note } from "@/lib/store";
import ResultCard from "../result-card";
import NotePhotos from "./note-photos";

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setNotes(getNotes()), []);

  return (
    <main>
      <h1>내 노트</h1>
      {notes.length === 0 && <p className="muted">아직 채점한 문제가 없어요.</p>}
      {notes.map((n) => (
        <div key={n.id} className="card">
          <button
            onClick={() => setOpen(open === n.id ? null : n.id)}
            style={{ all: "unset", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6 }}
            aria-expanded={open === n.id}
          >
            <span className="muted">
              {new Date(n.createdAt).toLocaleDateString("ko-KR")} · {PROVIDERS[n.provider].label} · {n.result.score}/25점
            </span>
            <span style={{ fontWeight: 500, lineHeight: 1.5 }}>{n.question}</span>
          </button>
          {open === n.id && (
            <>
              {n.photoIds && n.photoIds.length > 0 && <NotePhotos ids={n.photoIds} />}
              <ResultCard
                result={n.result}
                by={PROVIDERS[n.provider].label}
                excluded={n.excluded}
                onToggleNumber={(i) => {
                  toggleExcluded(n.id, i);
                  setNotes(getNotes());
                }}
                excludedConcepts={n.excludedConcepts}
                onToggleConcept={(i) => {
                  toggleExcluded(n.id, i, "concept");
                  setNotes(getNotes());
                }}
              />
              <button
                className="btn ghost"
                onClick={() => {
                  deleteNote(n.id);
                  setNotes(getNotes());
                }}
              >
                이 노트 삭제
              </button>
            </>
          )}
        </div>
      ))}
    </main>
  );
}
