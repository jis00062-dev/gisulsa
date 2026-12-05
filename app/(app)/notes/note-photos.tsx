"use client";

import { useEffect, useState } from "react";
import { getPhoto } from "@/lib/images";

export default function NotePhotos({ ids }: { ids: string[] }) {
  const [srcs, setSrcs] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all(ids.map((id) => getPhoto(id).catch(() => undefined))).then((r) => {
      if (alive) setSrcs(r.filter((x): x is string => !!x));
    });
    return () => {
      alive = false;
    };
  }, [ids]);
  if (srcs.length === 0) return null;
  return (
    <div className="photos">
      {srcs.map((s, i) => (
        <a key={i} className="photo" href={s} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s} alt={`답안 사진 ${i + 1}`} />
        </a>
      ))}
    </div>
  );
}
