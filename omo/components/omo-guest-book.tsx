"use client";
import { useState } from "react";
import { GripHorizontal, Plus } from "lucide-react";
import { NoteIcon } from "./studio/art";
import s from "./studio/guestbook.module.css";

const notes = [
  "첫 번째 메모",
  "두 번째 메모",
  "세 번째 메모",
  "네 번째 메모",
  "다섯번째 메모",
  "여섯번째 메모",
  "일곱번째 메모",
  "여덟번째 메모",
  "아홉번째 메모",
  "열번째 메모",
  "열한번째 메모",
  "열두번째 메모",
].map((content, i) => ({ id: i + 1, content }));

export default function OmoGuestbook() {
  const [items, setItems] = useState(notes);
  const [editing, setEditing] = useState<number>();
  const [draft, setDraft] = useState("");
  const [target, setTarget] = useState<number>();

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const ordered = [...items];
    const [moved] = ordered.splice(from, 1);
    ordered.splice(to, 0, moved);
    setItems(ordered);
  }
  function targetAt({ clientX, clientY }: React.PointerEvent) {
    const note = document
      .elementFromPoint(clientX, clientY)
      ?.closest<HTMLElement>("[data-note]");
    return note ? Number(note.dataset.note) : undefined;
  }

  return (
    <>
      <form
        className={s.create}
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          setItems([{ id: items.length + 1, content: draft.trim() }, ...items]);
          setDraft("");
        }}
      >
        <input
          aria-label="새 메모"
          placeholder="새 메모 작성하기..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button aria-label="메모 추가" disabled={!draft.trim()}>
          <Plus aria-hidden size={20} />
          추가
        </button>
      </form>
      <p className={s.hint}>메모는 이 화면에 머무는 동안만 남아요.</p>
      <ol className={s.notes}>
        {items.map(({ id, content }, index) => (
          <li
            key={id}
            data-note={index}
            data-active={target === index}
            data-color={(id - 1) % 4}
          >
            <div>
              <NoteIcon index={id - 1} />
              <span>{String(id).padStart(2, "0")}</span>
              <button
                type="button"
                aria-label={id + "번 메모 이동"}
                title="끌거나 방향키로 순서를 바꿔요"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setTarget(index);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    setTarget(targetAt(e));
                }}
                onPointerUp={(e) => {
                  move(index, targetAt(e) ?? index);
                  setTarget(undefined);
                }}
                onPointerCancel={() => setTarget(undefined)}
                onKeyDown={(e) => {
                  const columns = getComputedStyle(
                    e.currentTarget.closest("ol")!
                  ).gridTemplateColumns.split(" ").length;
                  const steps: Record<string, number> = {
                    ArrowLeft: -1,
                    ArrowRight: 1,
                    ArrowUp: -columns,
                    ArrowDown: columns,
                  };
                  if (steps[e.key]) {
                    e.preventDefault();
                    move(index, index + steps[e.key]);
                  }
                }}
              >
                <GripHorizontal size={19} aria-hidden />
              </button>
            </div>
            {editing === id ? (
              <textarea
                autoFocus
                aria-label="메모 편집"
                defaultValue={content}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.currentTarget.value = content;
                    e.currentTarget.blur();
                  }
                }}
                onBlur={(e) => {
                  const value = e.currentTarget.value.trim();
                  if (value)
                    setItems((prev) =>
                      prev.map((note) =>
                        note.id === id ? { id, content: value } : note
                      )
                    );
                  setEditing(undefined);
                }}
              />
            ) : (
              <button
                type="button"
                title="눌러서 수정하기"
                onClick={() => setEditing(id)}
              >
                {content}
              </button>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
