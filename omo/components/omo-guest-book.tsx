"use client";
import { useEffect, useRef, useState } from "react";
import { GripHorizontal, Plus, Trash2, Pencil } from "lucide-react";
import {
  MAX_LENGTH,
  type Change,
  type Note,
  type View,
} from "@/lib/guestbook/model";
import {
  loadNotes,
  messageFor,
  rememberOrder,
  saveNote,
} from "@/lib/guestbook/client";
import { NoteIcon } from "./studio/art";
import { RoomIcon } from "./studio/room-icon";
import s from "./studio/guestbook.module.css";

export default function OmoGuestbook() {
  const [view, setView] = useState<View>();
  const [editing, setEditing] = useState<Note>();
  const [removing, setRemoving] = useState<number>();
  const [draft, setDraft] = useState("");
  const operation = useRef<string>();
  const [target, setTarget] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const items = view?.notes ?? [];

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    loadNotes(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setView(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "메모를 불러오지 못했어요. 연결과 브라우저 저장 설정을 확인해 주세요."
          );
      });
    return () => controller.abort();
  }, [attempt]);

  async function save(change: Change) {
    if (!view || busy) return;
    setBusy(true);
    setError("");
    try {
      setView(await saveNote(view.mode, change));
      if (change.method === "POST") setDraft("");
      setEditing(undefined);
      setRemoving(undefined);
    } catch (reason) {
      setError(messageFor(reason));
    } finally {
      setBusy(false);
    }
  }

  function move(from: number, to: number) {
    if (!view || from === to || to < 0 || to >= items.length) return;
    const ordered = [...items];
    const [moved] = ordered.splice(from, 1);
    ordered.splice(to, 0, moved);
    setView({ ...view, notes: ordered });
    try {
      rememberOrder(view.mode, ordered);
    } catch {
      setError("순서를 저장하지 못했어요. 이 화면에서만 바뀐 순서로 보여요.");
    }
  }
  function targetAt({ clientX, clientY }: React.PointerEvent) {
    const note = document
      .elementFromPoint(clientX, clientY)
      ?.closest<HTMLElement>("[data-note]");
    return note ? Number(note.dataset.note) : undefined;
  }

  const composing = busy || !!editing || !!removing;
  return (
    <>
      <form
        className={s.create}
        onSubmit={(event) => {
          event.preventDefault();
          if (!composing && draft.trim()) {
            operation.current ??= crypto.randomUUID?.();
            void save({
              method: "POST",
              content: draft.trim(),
              operation: operation.current,
            });
          }
        }}
      >
        <input
          aria-label="새 메모"
          aria-describedby="guestbook-notice"
          placeholder="새 메모 작성하기..."
          disabled={!view || composing}
          maxLength={MAX_LENGTH}
          value={draft}
          onChange={(event) => {
            operation.current = undefined;
            setDraft(event.target.value);
          }}
        />
        <button
          aria-label="메모 추가"
          disabled={!view || composing || !draft.trim()}
        >
          <Plus size={20} aria-hidden />
          {busy && !editing && !removing ? "저장 중" : "추가"}
        </button>
      </form>
      <p className={s.hint} id="guestbook-notice">
        {view?.mode === "shared"
          ? "모든 방문자에게 공개돼요. 작성한 브라우저에서만 수정하거나 삭제할 수 있어요."
          : view
            ? "이 브라우저에만 저장돼요. 다른 방문자에게는 보이지 않아요."
            : error
              ? ""
              : "메모를 불러오고 있어요."}
        {draft.length > 0 && (
          <span>
            {draft.length}/{MAX_LENGTH}
          </span>
        )}
      </p>
      {error && (
        <div role="alert" className={s.warning}>
          {error}
          {!view && (
            <button onClick={() => retry(attempt + 1)}>다시 불러오기</button>
          )}
        </div>
      )}
      {view && !items.length && (
        <div className={s.empty}>
          <RoomIcon href="/guestbook" />
          <strong>아직 메모가 없어요.</strong>
          <p>첫 메모를 남겨 보세요.</p>
        </div>
      )}
      <ol className={s.notes} aria-busy={busy}>
        {items.map((note, index) => {
          const { id, version, mine, content } = note;
          return (
            <li
              key={id}
              data-note={index}
              data-active={target === index}
              data-color={(id - 1) % 4}
            >
              <div className={s.top}>
                <NoteIcon index={id - 1} />
                <span>{String(id).padStart(2, "0")}</span>
                <button
                  type="button"
                  disabled={busy || Boolean(editing)}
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

              {editing?.id === id ? (
                <>
                  <textarea
                    autoFocus
                    aria-label="메모 편집"
                    value={editing.content}
                    maxLength={MAX_LENGTH}
                    disabled={busy}
                    onChange={(event) =>
                      setEditing({ ...editing, content: event.target.value })
                    }
                    onKeyDown={(event) => {
                      if (
                        event.key === "Escape" &&
                        !event.nativeEvent.isComposing
                      ) {
                        setEditing(undefined);
                        setError("");
                      }
                    }}
                  />
                  <div className={s.actions}>
                    <button
                      disabled={busy}
                      onClick={() => {
                        setEditing(undefined);
                        setError("");
                      }}
                    >
                      취소
                    </button>
                    <button
                      aria-label="수정 저장"
                      disabled={busy || !editing.content.trim()}
                      onClick={() =>
                        save({
                          method: "PATCH",
                          id,
                          version,
                          content: editing.content.trim(),
                        })
                      }
                    >
                      저장
                    </button>
                  </div>
                </>
              ) : mine ? (
                <>
                  <button
                    className={s.text}
                    title="눌러서 수정하기"
                    disabled={composing}
                    onClick={() => {
                      setError("");
                      setEditing(note);
                    }}
                  >
                    {content}
                  </button>
                  <div className={s.actions}>
                    {removing === id ? (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => {
                            setRemoving(undefined);
                            setError("");
                          }}
                        >
                          취소
                        </button>
                        <button
                          aria-label="삭제 확인"
                          disabled={busy}
                          onClick={() =>
                            save({ method: "DELETE", id, version })
                          }
                        >
                          삭제
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          aria-label="메모 수정"
                          disabled={composing}
                          onClick={() => {
                            setError("");
                            setEditing(note);
                          }}
                        >
                          <Pencil size={15} aria-hidden />
                        </button>
                        <button
                          aria-label="메모 삭제"
                          disabled={composing}
                          onClick={() => {
                            setError("");
                            setRemoving(id);
                          }}
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <p className={s.text}>{content}</p>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
