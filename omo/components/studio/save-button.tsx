"use client";

import { Bookmark } from "lucide-react";
import { useBookmarks } from "./storage";
import s from "./studio.module.css";

export function SaveButton({ id }: { id: string }) {
  const { saved, toggle, error } = useBookmarks();
  const marked = saved.has(id);
  return (
    <div className={s.save}>
      <button type="button" aria-pressed={marked} onClick={() => toggle(id)}>
        <Bookmark size={18} fill={marked ? "currentColor" : "none"} />
        {marked ? "저장됨" : "저장"}
      </button>
      {error && (
        <p role="status">이 브라우저에서는 책갈피를 저장할 수 없습니다.</p>
      )}
    </div>
  );
}
