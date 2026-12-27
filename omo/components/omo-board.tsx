"use client";

import { useRef } from "react";
import Link from "next/link";
import { EmptyNotes } from "./studio/empty-notes";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  ChevronRight,
  ChevronLeft,
  CircleX,
  LayoutList,
  List,
  Search,
} from "lucide-react";
import { boardHref, boardState, normalize, type BoardState } from "@/lib/board";
import type { PostSummary } from "@/lib/posts";
import { OmoHeader } from "./omo-header";
import { Directory } from "./studio/directory";
import { useBookmarks } from "./studio/storage";
import s from "./studio/studio.module.css";

const PAGE_SIZE = 4;

function Results({
  state,
  posts,
}: {
  state: BoardState;
  posts: PostSummary[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const { tag, query, view, panel } = state;
  const saved = panel === "saved";
  const term = normalize(query);
  const activeTag = normalize(tag);
  const tags = new Map<string, string>();
  for (const post of posts)
    for (const label of post.tags) {
      if (!tags.has(normalize(label))) tags.set(normalize(label), label);
    }
  const filtered = posts.filter((post) => {
    const labels = post.tags.map(normalize);
    if (activeTag && !labels.includes(activeTag)) return false;
    if (term.startsWith("#")) return labels.includes(term.slice(1).trim());
    return (
      normalize(post.title).includes(term) ||
      normalize(post.text).includes(term) ||
      labels.some((label) => label.includes(term))
    );
  });
  const count = Math.ceil(filtered.length / PAGE_SIZE);
  const page = Math.min(state.page, count || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const displayed = saved
    ? filtered
    : filtered.slice(offset, offset + PAGE_SIZE);

  function update(changes: Partial<BoardState>) {
    window.history.replaceState(
      null,
      "",
      boardHref({ ...state, page: 1, ...changes })
    );
  }
  return (
    <div className={s.results}>
      {!saved && (
        <>
          <div className={s.search}>
            <Search size={20} />
            <input
              ref={input}
              type="search"
              aria-label="게시글 검색"
              placeholder="제목, 본문, 태그로 검색"
              value={query}
              onChange={(e) => update({ query: e.target.value })}
            />
            {query && (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => {
                  update({ query: "" });
                  input.current?.focus();
                }}
              >
                <CircleX aria-hidden size={18} />
              </button>
            )}
            <Link href="/board" aria-label="검색 닫기">
              닫기
            </Link>
          </div>
          <div className={s.filters} role="group" aria-label="태그 필터">
            {["", ...Array.from(tags.values())].map((label) => {
              const selected = normalize(label) === activeTag;
              return (
                <button
                  key={label}
                  aria-pressed={selected}
                  onClick={() => update({ tag: selected ? "" : label })}
                >
                  {label ? "#" + label : "전체"}
                </button>
              );
            })}
          </div>
        </>
      )}
      <div className={s.titleRow}>
        <h1 aria-live="polite" aria-atomic="true">
          {saved ? "저장한 글" : "검색 결과"}
          <sup>{filtered.length}</sup>
        </h1>
        {saved ? (
          <Link href="/board">전체 글 보기</Link>
        ) : (
          <button
            onClick={() =>
              update({ page, view: view === "card" ? "list" : "card" })
            }
          >
            {view === "card" ? (
              <>
                <List aria-hidden size={16} />
                리스트 보기
              </>
            ) : (
              <>
                <LayoutList aria-hidden size={16} />
                카드 보기
              </>
            )}
          </button>
        )}
      </div>
      {!displayed.length && <EmptyNotes saved={saved} />}
      <ul className={s.matches}>
        {displayed.map((post) => (
          <li key={post.index}>
            <Link href={boardHref({ ...state, page }, post.index)}>
              <div>
                <small>{post.tags.map((t) => "#" + t).join(" · ")}</small>
                <h3>{post.title}</h3>
                {view === "card" && !saved && <p>{post.text.slice(0, 160)}</p>}
                {(post.author || post.date) && (
                  <div className={s.byline}>
                    {post.author}{" "}
                    {post.date && <time dateTime={post.date}>{post.date}</time>}
                  </div>
                )}
              </div>
              <ChevronRight size={16} />
            </Link>
          </li>
        ))}
      </ul>
      {!saved && count > 1 && (
        <div className={s.pages} role="navigation" aria-label="게시판 페이지">
          <button
            aria-label="이전 페이지"
            disabled={page === 1}
            onClick={() => update({ page: page - 1 })}
          >
            <ChevronLeft size={16} aria-hidden />
          </button>
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              aria-current={page === i + 1 ? "page" : undefined}
              onClick={() => update({ page: i + 1 })}
            >
              {i + 1}
            </button>
          ))}
          <button
            aria-label="다음 페이지"
            disabled={page === count}
            onClick={() => update({ page: page + 1 })}
          >
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

export function OmoBoard({ posts }: { posts: PostSummary[] }) {
  const params = useSearchParams();
  const state = boardState((key) => params.get(key));
  const { saved } = useBookmarks();
  const search = state.panel === "search";
  const bookmarks = state.panel === "saved";
  function switchPanel(panel: "search" | "saved") {
    const active = panel === state.panel;
    window.history.pushState(
      null,
      "",
      active ? "/board" : "/board?" + panel + "=1"
    );
    if (!active && panel === "search")
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLInputElement>('input[type="search"]')
          ?.focus()
      );
    window.scrollTo(0, 0);
  }
  return (
    <main className={s.studio}>
      <OmoHeader>
        <button
          aria-label="글 검색"
          title="글 검색"
          aria-pressed={search}
          onClick={() => switchPanel("search")}
        >
          <Search size={22} />
        </button>
        <button
          aria-label="저장한 글"
          title="저장한 글"
          aria-pressed={bookmarks}
          onClick={() => switchPanel("saved")}
        >
          <Bookmark size={21} fill={bookmarks ? "currentColor" : "none"} />
          {saved.size > 0 && !bookmarks && <i />}
        </button>
      </OmoHeader>
      <div className={s.shell}>
        {state.panel ? (
          <Results
            posts={
              bookmarks ? posts.filter((post) => saved.has(post.index)) : posts
            }
            state={state}
          />
        ) : (
          <Directory posts={posts} />
        )}
      </div>
    </main>
  );
}
