"use client";

import { useEffect, useState, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Check, Copy, X } from "lucide-react";
import { Wordmark } from "../studio/art";
import { ThemeToggle } from "../studio/theme";
import { importMarkdown, loadDrafts, persist } from "@/lib/editor/draft";
import {
  issue,
  today,
  type Change,
  type Draft,
  type RecordEntry,
} from "@/lib/editor/fields";
import Library, { type Prompt, type Tab } from "./library";
import { Composer, article } from "./composer";
import t from "../studio/studio.module.css";
import s from "./editor.module.css";

type Access = {
  target: "local" | "preview" | "production";
  expiresAt: number;
  code?: string;
  posts?: RecordEntry[];
};
const targetName = { local: "로컬", preview: "미리보기", production: "운영" };
function Dialog({
  children,
  close,
  busy,
}: {
  children: ReactNode;
  close: () => void;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={s.dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-labelledby="action-title"
    >
      <button
        className={s.close}
        aria-label="닫기"
        disabled={busy}
        onClick={close}
      >
        <X size={19} />
      </button>
      {children}
    </dialog>
  );
}

function newDraft(): Draft {
  return {
    id: crypto.randomUUID(),
    updated: 0,
    version: null,
    title: "",
    index: "",
    body: "",
    tags: [],
    date: today(),
  };
}

export default function Editor() {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draft, setDraft] = useState<Draft>();
  const [tab, setTab] = useState<Tab>("임시 글");
  const [access, setAccess] = useState<Access>();
  const [prompt, setPrompt] = useState<Prompt>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lost, setLost] = useState(false);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");
  const code = useRef<HTMLInputElement>(null);
  const latest = useRef(0);

  function list() {
    try {
      const { records, damaged } = loadDrafts();
      setDrafts(records);
      if (damaged)
        setError(
          "일부 임시 글을 읽지 못했어요. 원본은 이 브라우저에 남겨 뒀어요."
        );
    } catch {
      setError("임시 글을 읽지 못했어요. 브라우저 저장 설정을 확인해 주세요.");
    }
  }
  async function connection(signal?: AbortSignal) {
    const request = ++latest.current;
    try {
      const response = await fetch("/api/editor", {
        cache: "no-store",
        signal,
      });
      if (!response.ok) throw Error();
      const state: Access = await response.json();
      if (!signal?.aborted && request === latest.current) setAccess(state);
      return state;
    } catch {
      if (!signal?.aborted && request === latest.current) setAccess(undefined);
    }
  }
  useEffect(() => {
    list();
    const controller = new AbortController();
    void connection(controller.signal);
    window.addEventListener("storage", list);
    return () => {
      controller.abort();
      window.removeEventListener("storage", list);
    };
  }, []);
  useEffect(() => {
    if (busy || !access?.expiresAt) return;
    const expiry = setTimeout(
      () => {
        setAccess(undefined);
        setPrompt(undefined);
        setNotice("글 관리 시간이 끝났어요. 다시 승인해 주세요.");
      },
      Math.max(0, access.expiresAt - Date.now())
    );
    return () => clearTimeout(expiry);
  }, [access?.expiresAt, busy]);
  useEffect(() => {
    function guard(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    if (lost) window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [lost]);

  function reset() {
    setNotice("");
    setError("");
    setLink("");
    setCopied(false);
  }
  function update(next: Draft) {
    const updated = Math.max(Date.now(), next.updated + 1);
    try {
      const saved = { ...next, updated };
      persist(saved, next.updated);
      setDraft(saved);
      setLost(false);
      setError("");
    } catch {
      setDraft(next);
      setLost(true);
      setError(
        "자동 저장하지 못했어요. 다른 탭의 변경 사항이나 저장 공간을 확인하고 .md 파일로 저장해 주세요."
      );
    }
  }
  function open(selected?: Draft | RecordEntry) {
    reset();
    setLost(false);
    if (!selected) setDraft(newDraft());
    else if ("id" in selected) setDraft(selected);
    else {
      const existing = drafts.find(
        (d) => d.index === selected.index && d.version === selected.version
      );
      if (existing) {
        setDraft(existing);
        setNotice("수정 중이던 임시 글을 열었어요.");
      } else {
        setDraft({ ...newDraft(), ...selected });
        if (drafts.some((d) => d.index === selected.index && d.version))
          setNotice(
            "최신 발행본을 열었어요. 이전 초안은 임시 글에 그대로 있어요."
          );
      }
    }
    window.scrollTo(0, 0);
  }
  function back() {
    if (
      lost &&
      !window.confirm("저장하지 못한 내용이 사라져요. 글 관리로 돌아갈까요?")
    )
      return;
    reset();
    setDraft(undefined);
    setLost(false);
    setTab("임시 글");
    list();
    window.scrollTo(0, 0);
  }
  async function upload(file: File) {
    reset();
    try {
      if (file.size > 384000) throw Error();
      const entry = await importMarkdown(await file.text());
      update({ ...newDraft(), ...entry });
      window.scrollTo(0, 0);
    } catch {
      setError(
        "파일을 읽지 못했어요. Markdown 형식과 본문 길이(6만 자 이내)를 확인해 주세요."
      );
    }
  }

  function ask(action: Prompt) {
    reset();
    if (action.action === "publish" && draft) {
      const message = issue(article(draft));
      if (message) {
        setError(message);
        window.scrollTo(0, 0);
        return;
      }
      if (!access?.posts) action = { action: "approve" };
    }
    if (action.action === "approve" && !access) void connection();
    setPrompt(action);
  }
  async function confirm() {
    if (!prompt || busy) return;
    setBusy(true);
    setError("");
    try {
      if (prompt.action === "approve") {
        const next = await connection();
        if (!next) {
          setError(
            "서버에 연결하지 못했어요. 임시 글은 계속 작성할 수 있어요."
          );
          return;
        }
        if (!next.posts) {
          setError("아직 승인 대기 중이에요. 이 화면의 코드를 확인해 주세요.");
          return;
        }
        setPrompt(undefined);
        setNotice("이 브라우저에서 글을 관리할 수 있어요.");
        return;
      }
      if (prompt.action === "discard") {
        persist(prompt.draft, prompt.draft.updated, true);
        list();
        setPrompt(undefined);
        return;
      }
      const change: Change =
        prompt.action === "publish"
          ? {
              action: "publish",
              version: draft!.version,
              entry: article(draft!),
            }
          : {
              action: prompt.action,
              index: prompt.post.index,
              version: prompt.post.version,
            };
      ++latest.current;
      const response = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      if (!response.ok) {
        if (response.status === 403) {
          setAccess(undefined);
          await connection();
          setPrompt({ action: "approve" });
          setError("글 관리 승인이 만료됐어요.");
          return;
        }
        if (response.status === 409) {
          const refreshed = await connection();
          setError(
            change.action === "publish" &&
              !change.version &&
              refreshed?.posts?.some((p) => p.index === change.entry.index)
              ? "이미 쓰고 있는 글 주소예요. 글 주소를 바꿔 주세요."
              : "다른 변경과 겹쳤어요. 발행 글에서 최신 내용을 확인해 주세요."
          );
          return;
        }
        if (response.status === 507) {
          setError("저장 공간이 부족해요. 임시 글을 파일로 저장해 주세요.");
          return;
        }
        throw Error();
      }
      setAccess(await response.json());
      router.refresh();
      setPrompt(undefined);
      if (change.action === "publish") {
        if (draft?.updated)
          try {
            persist(draft, draft.updated, true);
          } catch {
            setError("다른 탭에서 바뀐 임시 글은 그대로 남겨 두었어요.");
          }
        list();
        setDraft(undefined);
        setLost(false);
        setTab("발행 글");
        setLink(change.entry.index);
        setNotice(
          change.version ? "수정한 내용을 발행했어요." : "새 글을 발행했어요."
        );
      } else {
        setNotice(
          change.action === "archive"
            ? "글을 보관함으로 옮겼어요."
            : "기존 주소로 글을 복원했어요."
        );
      }
      window.scrollTo(0, 0);
    } catch {
      setError(
        prompt.action === "discard"
          ? "임시 글을 다시 불러온 뒤 삭제해 주세요."
          : "저장 결과를 확인하지 못했어요. 임시 글은 지우지 않았어요. 다시 시도하기 전에 발행 글을 확인해 주세요."
      );
    } finally {
      setBusy(false);
    }
  }

  const action = prompt?.action;
  const title =
    action === "approve"
      ? "글 관리 승인"
      : action === "publish"
        ? draft?.version
          ? "수정한 글을 발행할까요?"
          : "글을 발행할까요?"
        : action === "discard"
          ? "임시 글을 삭제할까요?"
          : action === "restore"
            ? "글을 복원할까요?"
            : "글을 보관할까요?";
  const environment = access ? targetName[access.target] : "";
  const button =
    action === "approve"
      ? "승인 확인"
      : action === "discard"
        ? "삭제 확인"
        : action === "restore"
          ? "복원 확인"
          : action === "archive"
            ? "보관 확인"
            : "발행 확인";
  return (
    <main className={t.studio + " " + s.page}>
      <div className={s.shell}>
        <header className={s.header}>
          <Wordmark />
          <div>
            {access?.posts ? (
              <span className={s.on}>
                <Check size={15} />
                {environment} · 승인됨
              </span>
            ) : (
              <button onClick={() => ask({ action: "approve" })}>
                <KeyRound size={15} />글 관리 승인
              </button>
            )}
            <ThemeToggle />
          </div>
        </header>
        {!prompt && error && (
          <p role="alert" className={s.alert}>
            {error}
          </p>
        )}
        {notice && (
          <p className={s.notice} aria-live="polite">
            {notice}{" "}
            {link && (
              <a href={"/omo-board-detail?index=" + encodeURIComponent(link)}>
                글 보기
              </a>
            )}
          </p>
        )}
        {draft ? (
          <Composer
            draft={draft}
            update={update}
            storageError={lost}
            back={back}
            publish={() => ask({ action: "publish" })}
          />
        ) : (
          <Library
            tab={tab}
            switchTab={(name) => {
              reset();
              setTab(name);
            }}
            drafts={drafts}
            posts={access?.posts}
            open={open}
            file={upload}
            prompt={ask}
          />
        )}
      </div>
      {prompt && (
        <Dialog
          busy={busy}
          close={() => {
            setPrompt(undefined);
            setError("");
          }}
        >
          <h2 id="action-title">{title}</h2>
          {prompt.action === "approve" ? (
            <>
              <p>
                이 브라우저의 확인 코드를 복사해 터미널에서 승인해 주세요. 승인
                후 15분 동안 {environment} 환경에서 글을 관리할 수 있어요.
              </p>
              {access?.code && (
                <div className={s.code}>
                  <input
                    readOnly
                    ref={code}
                    aria-label="글 관리 확인 코드"
                    value={access.code}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    aria-label="코드 복사"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(access.code!);
                        setCopied(true);
                      } catch {
                        code.current?.select();
                        setError("선택된 확인 코드를 직접 복사해 주세요.");
                      }
                    }}
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                  </button>
                </div>
              )}
            </>
          ) : prompt.action === "discard" ? (
            <p>
              이 브라우저에 저장한 임시 글을 지우면 되돌릴 수 없어요. 발행한
              글은 그대로 남아요.
            </p>
          ) : (
            <>
              <strong>
                {prompt.action === "publish" ? draft?.title : prompt.post.title}
              </strong>
              {prompt.action === "publish" && draft && (
                <small>글 주소 · {article(draft).index}</small>
              )}
              <p>
                {prompt.action === "archive"
                  ? "방문자가 볼 수 없게 숨깁니다. 보관함에서 다시 복원할 수 있어요."
                  : environment + " 환경의 방문자에게 공개돼요."}
              </p>
            </>
          )}
          {error && (
            <p role="alert" className={s.alert}>
              {error}
            </p>
          )}
          <div className={s.row}>
            <button
              disabled={busy}
              onClick={() => {
                setPrompt(undefined);
                setError("");
              }}
            >
              취소
            </button>
            <button disabled={busy} className={s.primary} onClick={confirm}>
              {busy ? "확인 중" : button}
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
