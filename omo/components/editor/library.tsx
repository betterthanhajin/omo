import Image from "next/image";
import { useRef } from "react";
import {
  Archive,
  ArchiveRestore,
  Plus,
  Trash2,
  FileUp,
  LockKeyhole,
  ChevronRight,
  SquarePen,
} from "lucide-react";
import type { Draft, RecordEntry } from "@/lib/editor/fields";
import { NoteIcon, FolderIcon } from "../studio/art";
import studio from "@/public/studio.png";
import s from "./editor.module.css";

export type Tab = "임시 글" | "발행 글" | "보관함";
export type Prompt =
  | { action: "discard"; draft: Draft }
  | { action: "archive" | "restore"; post: RecordEntry }
  | { action: "publish" }
  | { action: "approve" };
type Props = {
  tab: Tab;
  switchTab: (t: Tab) => void;
  drafts: Draft[];
  posts?: RecordEntry[];
  open: (d?: Draft | RecordEntry) => void;
  file: (file: File) => void;
  prompt: (p: Prompt) => void;
};
export default function Library({
  tab,
  switchTab,
  drafts,
  posts,
  open,
  file,
  prompt,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const archived = tab === "보관함";
  const entries = posts?.filter((item) => item.archived === archived);
  const tabs: Tab[] = ["임시 글", "발행 글", "보관함"];
  return (
    <>
      <div className={s.hero}>
        <div>
          <h1>글 관리</h1>
          <button className={s.primary} onClick={() => open()}>
            <Plus size={18} />새 글 쓰기
          </button>
        </div>
        <Image src={studio} alt="" priority unoptimized />
      </div>
      <div className={s.tabs}>
        {tabs.map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => switchTab(name)}
          >
            {name}
            {name === "임시 글" ? (
              <span>{drafts.length}</span>
            ) : (
              posts && (
                <span>
                  {
                    posts.filter((p) => p.archived === (name === "보관함"))
                      .length
                  }
                </span>
              )
            )}
          </button>
        ))}
      </div>
      {tab === "임시 글" ? (
        <>
          {!drafts.length && (
            <div className={s.empty}>
              <FolderIcon open index={0} />
              <strong>아직 임시 글이 없어요.</strong>
              <p>작성 중인 글은 이 브라우저에만 저장돼요.</p>
            </div>
          )}
          <ul>
            {drafts.map((d, i) => (
              <li key={d.id} className={s.item}>
                <button onClick={() => open(d)}>
                  <NoteIcon index={i} />
                  <span>
                    {d.title || "제목 없음"}
                    <small>
                      {d.version ? "수정 중 · " : ""}
                      {new Date(d.updated).toLocaleString("ko-KR", {
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </button>
                <button
                  aria-label="임시 글 삭제"
                  onClick={() => prompt({ action: "discard", draft: d })}
                >
                  <Trash2 size={17} />
                </button>
              </li>
            ))}
          </ul>
          <div className={s.file}>
            <input
              ref={input}
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              hidden
              aria-label="Markdown 파일"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) file(f);
                e.target.value = "";
              }}
            />
            <button onClick={() => input.current?.click()}>
              <FileUp size={17} />
              Markdown 불러오기
            </button>
            {!!drafts.length && (
              <p>
                이 브라우저에만 저장돼요. 다른 기기에서 이어 쓰려면 .md 파일로
                저장하세요.
              </p>
            )}
          </div>
        </>
      ) : !posts ? (
        <div className={s.empty}>
          <LockKeyhole size={26} />
          <strong>글 관리 승인이 필요해요.</strong>
          <p>승인한 브라우저에서 글을 수정하거나 보관할 수 있어요.</p>
          <button
            className={s.secondary}
            onClick={() => prompt({ action: "approve" })}
          >
            브라우저 승인
          </button>
        </div>
      ) : (
        <>
          {!entries?.length && (
            <div className={s.empty}>
              <FolderIcon index={2} open />
              <p>{archived ? "보관한 글이 없어요." : "발행한 글이 없어요."}</p>
            </div>
          )}
          <ul>
            {entries?.map((p, i) => (
              <li key={p.index} className={s.item}>
                {archived ? (
                  <div>
                    <NoteIcon index={i} />
                    <span>
                      {p.title}
                      <small>{p.index}</small>
                    </span>
                  </div>
                ) : (
                  <button onClick={() => open(p)}>
                    <NoteIcon index={i} />
                    <span>
                      {p.title}
                      <small>
                        {[p.date, p.tags.join(" · ")]
                          .filter(Boolean)
                          .join(" · ") || p.index}
                      </small>
                    </span>
                    <SquarePen size={16} />
                  </button>
                )}
                <button
                  aria-label={archived ? "글 복원" : "글 보관"}
                  title={archived ? "글 복원" : "글 보관"}
                  onClick={() =>
                    prompt({
                      action: archived ? "restore" : "archive",
                      post: p,
                    })
                  }
                >
                  {archived ? (
                    <ArchiveRestore size={18} />
                  ) : (
                    <Archive size={18} />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
