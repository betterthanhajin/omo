import Link from "next/link";
import { ChevronDown, ChevronRight, ArrowUp } from "lucide-react";
import { boardHref, groupPosts } from "@/lib/board";
import type { PostSummary } from "@/lib/posts";
import { FolderIcon, NoteIcon, StudioScene } from "./art";
import { useFolders } from "./storage";
import s from "./studio.module.css";

const number = (n: number) => String(n).padStart(2, "0");

export function Directory({ posts }: { posts: PostSummary[] }) {
  const groups = groupPosts(posts);
  const { open, expanded, toggle, toggleAll } = useFolders(
    groups.map((g) => g.name)
  );
  return (
    <>
      <div className={s.workspace}>
        <StudioScene priority />
        <div className={s.notes}>
          <div className={s.titleRow}>
            <h1>
              작업 노트<sup>{number(posts.length)}</sup>
            </h1>
            {groups.length > 0 && (
              <button onClick={toggleAll}>
                {expanded ? "모두 접기" : "모두 펼치기"}
              </button>
            )}
          </div>
          {groups.length === 0 && (
            <p role="status">아직 발행된 글이 없습니다.</p>
          )}
          <div className={s.directory}>
            {groups.map(({ name, posts }, index) => {
              const active = open.has(name);
              return (
                <div key={name}>
                  <h2>
                    <button
                      className={s.folder}
                      aria-expanded={active}
                      aria-controls={"folder-" + index}
                      onClick={() => toggle(name)}
                    >
                      <FolderIcon index={index} open={active} />
                      <span>{name}</span>
                      <small>{number(posts.length)}</small>
                      <ChevronDown size={18} />
                    </button>
                  </h2>
                  <ul
                    className={s.files}
                    id={"folder-" + index}
                    hidden={!active}
                  >
                    {posts.map((post) => (
                      <li key={post.index}>
                        <Link
                          className={s.file}
                          href={boardHref(
                            { query: "", tag: "", page: 1, view: "card" },
                            post.index
                          )}
                        >
                          <NoteIcon index={index} />
                          <span>{post.title}</span>
                          <ChevronRight size={15} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <footer className={s.footer}>
        <span>HAJIN LEE / OMO</span>
        <Link href="/write" prefetch={false}>
          글 관리
        </Link>
        <Link href="/intro">인트로</Link>
        <button aria-label="맨 위로" onClick={() => window.scrollTo(0, 0)}>
          <ArrowUp size={20} />
        </button>
      </footer>
    </>
  );
}
