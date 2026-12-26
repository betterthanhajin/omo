"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Note } from "@/lib/guestbook/model";
import { NoteIcon } from "./studio/art";
import s from "./studio/guestbook.module.css";

type Entry = Omit<Note, "mine">;
type Access =
  | { code: string; expiresAt: 0 }
  | { expiresAt: number; notes: Entry[] };
const endpoint = "/api/guestbook/admin";

export default function GuestbookAdmin() {
  const [access, setAccess] = useState<Access>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState<number>();
  const [busy, setBusy] = useState(true);
  const [copied, setCopied] = useState(false);
  const [checked, setChecked] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async (note?: Entry, signal?: AbortSignal) => {
    setPending(undefined);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        signal,
        cache: "no-store",
        ...(note && {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: note.id, version: note.version }),
        }),
      });
      if (!response.ok) {
        if (response.status === 409 || (note && response.status === 404)) {
          setError(
            "메모가 바뀌었거나 이미 삭제됐어요. 새로고침한 뒤 다시 확인해 주세요."
          );
        } else {
          setAccess(undefined);
          setError(
            response.status === 403
              ? "관리 권한이 만료되거나 해제됐어요."
              : response.status === 404
                ? "공유 방명록에서만 관리할 수 있어요."
                : "방명록에 연결하지 못했어요. 다시 시도해 주세요."
          );
        }
        return;
      }
      const current: Access = await response.json();
      if (!signal?.aborted) {
        setAccess(current);
        setChecked(!signal && "code" in current);
      }
    } catch {
      if (!signal?.aborted)
        setError("새로고침해서 방명록 상태를 확인해 주세요.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void refresh(undefined, controller.signal);
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (!access?.expiresAt) return;
    const timeout = window.setTimeout(
      () => {
        setAccess(undefined);
        setError("관리 시간이 끝났어요. 새로고침해서 다시 승인해 주세요.");
      },
      Math.max(0, access.expiresAt - Date.now())
    );
    return () => clearTimeout(timeout);
  }, [access?.expiresAt]);

  const active = access && "notes" in access ? access : undefined;
  return (
    <section className={s.management} aria-label="방명록 관리">
      <div className={s.toolbar}>
        <strong>방명록 관리</strong>
        <Link href="/guestbook">방명록으로</Link>
      </div>
      {error && (
        <p className={s.warning} role="alert">
          {error}
        </p>
      )}
      {access && "code" in access ? (
        <div className={s.approval}>
          <strong role="status">
            {checked ? "아직 승인 대기 중이에요." : "승인 대기"}
          </strong>
          <p>
            확인 코드를 복사한 뒤 터미널에서 이 브라우저를 승인해 주세요. 승인
            후 15분 동안 메모를 삭제할 수 있어요.
          </p>
          <input
            ref={input}
            readOnly
            aria-label="브라우저 확인 코드"
            value={access.code}
            onFocus={(e) => e.target.select()}
          />
          <div className={s.toolbar}>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(access.code);
                  setCopied(true);
                } catch {
                  input.current?.select();
                  setError("선택된 코드를 길게 눌러 복사해 주세요.");
                }
              }}
            >
              {copied ? "복사했어요" : "코드 복사"}
            </button>
            <button disabled={busy} onClick={() => refresh()}>
              승인 확인
            </button>
          </div>
        </div>
      ) : (
        <div className={s.toolbar}>
          <span role="status">
            {active
              ? "관리 중 · " +
                new Date(active.expiresAt).toLocaleTimeString("ko-KR", {
                  hour: "2-digit",
                  minute: "2-digit",
                }) +
                "까지"
              : busy
                ? "확인 중"
                : "연결 대기"}
          </span>
          <button onClick={() => refresh()} disabled={busy}>
            새로고침
          </button>
        </div>
      )}
      {active &&
        (active.notes.length === 0 ? (
          <p className={s.hint}>아직 메모가 없어요.</p>
        ) : (
          <ol className={s.notes} aria-busy={busy}>
            {active.notes.map((note) => (
              <li key={note.id} data-color={(note.id - 1) % 4}>
                <div className={s.top}>
                  <NoteIcon index={note.id - 1} />
                  <span>{String(note.id).padStart(2, "0")}</span>
                </div>
                <p className={s.text}>{note.content}</p>
                {pending === note.id && (
                  <p className={s.caution}>삭제하면 되돌릴 수 없어요.</p>
                )}
                <div className={s.actions}>
                  {pending === note.id ? (
                    <>
                      <button onClick={() => setPending(undefined)}>
                        취소
                      </button>
                      <button
                        aria-label="삭제 확인"
                        disabled={busy}
                        onClick={() => refresh(note)}
                      >
                        삭제 확인
                      </button>
                    </>
                  ) : (
                    <button
                      disabled={busy || !!error}
                      onClick={() => setPending(note.id)}
                    >
                      관리자 삭제
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ))}
    </section>
  );
}
