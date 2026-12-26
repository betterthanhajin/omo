"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { BookHeart, Calendar } from "lucide-react";
import omoSearch from "@/public/omo-search.svg";
import { boardHref, type BoardState } from "@/lib/board";
import type { PostSummary } from "@/lib/posts";

const PAGE_SIZE = 4;

function normalize(value: string) {
  return value.trim().normalize("NFC").toLowerCase();
}

export function OmoBoard({ posts }: { posts: PostSummary[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const term = normalize(query);
  const tag = params.get("tag") ?? "";
  const activeTag = normalize(tag);
  const viewMode = params.get("view") === "list" ? "list" : "card";
  const tags = new Map<string, string>();
  for (const post of posts) {
    for (const label of post.tags) {
      if (!tags.has(normalize(label))) tags.set(normalize(label), label);
    }
  }

  const filteredData = posts.filter((post) => {
    const labels = post.tags.map(normalize);
    if (activeTag && !labels.includes(activeTag)) return false;
    if (term.startsWith("#")) return labels.includes(term.slice(1).trim());
    return (
      normalize(post.title).includes(term) ||
      normalize(post.text).includes(term) ||
      labels.some((label) => label.includes(term))
    );
  });
  const pageCount = Math.ceil(filteredData.length / PAGE_SIZE);
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, pageCount || 1)
      : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const pageData = filteredData.slice(offset, offset + PAGE_SIZE);
  const state: BoardState = { query, tag, view: viewMode, page };

  function updateBoard(changes: Partial<BoardState>) {
    // Preserve the list when going back without adding a history entry per keystroke.
    window.history.replaceState(null, "", boardHref({ ...state, ...changes }));
  }

  // 카드 뷰 렌더링
  const renderCardView = () => (
    <div className="grid grid-cols-1 lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 gap-4 p-2">
      {pageData.map((item) => (
        <Link
          key={item.index}
          href={boardHref(state, item.index)}
          className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300"
        >
          <div className="p-4 flex flex-col h-full">
            <div className="flex-grow">
              <h3 className="text-[#645555] font-semibold mb-2 text-lg">
                {item.title}
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                {item.text.length > 100
                  ? item.text.slice(0, 100) + "..."
                  : item.text}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
              {item.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
              {item.author && <span>{item.author}</span>}
              {item.date && (
                <time dateTime={item.date} className="flex items-center gap-1">
                  <Calendar size={12} />
                  {item.date}
                </time>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );

  const showAuthors = posts.some((post) => post.author);
  const showDates = posts.some((post) => post.date);

  // 리스트 뷰 렌더링
  const renderListView = () => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50 border-y border-gray-200">
            <th className="px-4 py-3 text-left font-medium text-gray-600 w-12">
              #
            </th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">
              제목
            </th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">
              태그
            </th>
            {showAuthors && (
              <th className="px-4 py-3 text-left font-medium text-gray-600 w-24">
                작성자
              </th>
            )}
            {showDates && (
              <th className="px-4 py-3 text-left font-medium text-gray-600 w-28">
                날짜
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {pageData.map((item, index) => (
            <tr
              key={item.index}
              className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors duration-150"
              onClick={(event) => {
                if (!(event.target as Element).closest("a")) {
                  router.push(boardHref(state, item.index));
                }
              }}
            >
              <td className="px-4 py-3 text-gray-500">{offset + index + 1}</td>
              <td className="px-4 py-3 font-medium">
                <Link href={boardHref(state, item.index)}>{item.title}</Link>
              </td>
              <td className="px-4 py-3 text-gray-600 text-sm">
                {item.tags.map((tag) => "#" + tag).join(" ")}
              </td>
              {showAuthors && (
                <td className="px-4 py-3 text-gray-600 text-sm">
                  {item.author}
                </td>
              )}
              {showDates && (
                <td className="px-4 py-3 text-gray-600 text-sm">{item.date}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="w-full h-full bg-white rounded-lg shadow-sm p-4 mt-14">
      <div className="pb-4 mb-4">
        <h2 className="text-[#645555] font-bold text-xl p-2 flex items-center gap-2">
          <BookHeart className="text-[#ff9999]" />
          <span>OMO - 게시판</span>
        </h2>
      </div>

      <div className="flex items-center justify-between mb-4 px-2">
        <div className="flex gap-2">
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              viewMode === "list"
                ? "bg-[#ffdada] text-[#645555]"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
            aria-pressed={viewMode === "list"}
            onClick={() => updateBoard({ view: "list" })}
          >
            리스트 보기
          </button>
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              viewMode === "card"
                ? "bg-[#ffdada] text-[#645555]"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
            aria-pressed={viewMode === "card"}
            onClick={() => updateBoard({ view: "card" })}
          >
            카드 보기
          </button>
        </div>

        <div className="relative w-64">
          <input
            type="text"
            className="w-full p-2 pl-9 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#ff9999] focus:border-[#ff9999]"
            placeholder="검색..."
            aria-label="게시글 검색"
            value={query}
            onChange={(event) =>
              updateBoard({ query: event.target.value, page: 1 })
            }
          />
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
            <Image src={omoSearch} alt="" width="16" height="16" />
          </div>
        </div>
      </div>

      {tags.size > 0 && (
        <div
          role="group"
          aria-label="태그 필터"
          className="flex flex-wrap gap-2 mb-4 px-2"
        >
          {["", ...Array.from(tags.values())].map((label) => {
            const selected = activeTag === normalize(label);
            return (
              <button
                key={label}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  updateBoard({ tag: selected ? "" : label, page: 1 })
                }
                className={`px-3 py-1 rounded-md text-sm font-medium break-all ${
                  selected
                    ? "bg-[#ffdada] text-[#645555]"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {label ? "#" + label : "전체"}
              </button>
            );
          })}
        </div>
      )}

      {pageData.length === 0 ? (
        <p role="status">검색 결과가 없습니다.</p>
      ) : viewMode === "card" ? (
        renderCardView()
      ) : (
        renderListView()
      )}

      {pageCount > 1 && (
        <div className="flex justify-center mt-6">
          <nav
            aria-label="게시판 페이지"
            className="flex items-center gap-1 bg-transparent"
          >
            <button
              aria-label="이전 페이지"
              disabled={page === 1}
              onClick={() => updateBoard({ page: page - 1 })}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-300 hover:bg-gray-100"
            >
              &laquo;
            </button>
            {Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                aria-current={page === i + 1 ? "page" : undefined}
                onClick={() => updateBoard({ page: i + 1 })}
                className={`w-8 h-8 flex items-center justify-center rounded-md ${
                  page === i + 1
                    ? "bg-[#ffdada] text-[#645555] font-medium"
                    : "border border-gray-300 hover:bg-gray-100"
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              aria-label="다음 페이지"
              disabled={page === pageCount}
              onClick={() => updateBoard({ page: page + 1 })}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-300 hover:bg-gray-100"
            >
              &raquo;
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
