"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { BookHeart, Calendar, MessageCircle, Eye } from "lucide-react";
import omoSearch from "@/public/omo-search.svg";
import { boardHref, type BoardState } from "@/lib/board";
import { posts } from "@/lib/posts";

const PAGE_SIZE = 4;

type BoardPost = (typeof posts)[number] & {
  date?: string;
  author?: string;
  views?: number;
  comments?: number;
};

export function OmoBoard() {
  const router = useRouter();
  const params = useSearchParams();
  const [boardData, setBoardData] = useState<BoardPost[]>(posts);

  // 초기 데이터 로드
  useEffect(() => {
    const enhancedData = posts.map((item, index) => ({
      ...item,
      date: new Date(Date.now() - index * 86400000).toLocaleDateString(),
      author: `사용자${index + 1}`,
      views: Math.floor(Math.random() * 100) + 10,
      comments: Math.floor(Math.random() * 20),
    }));
    setBoardData(enhancedData);
  }, []);

  const query = params.get("q") ?? "";
  const term = query.trim().toLowerCase();
  const viewMode = params.get("view") === "list" ? "list" : "card";
  const filteredData = boardData.filter(
    (item) =>
      item.title.toLowerCase().includes(term) ||
      item.contents.toLowerCase().includes(term)
  );
  const pageCount = Math.ceil(filteredData.length / PAGE_SIZE);
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, pageCount || 1)
      : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const pageData = filteredData.slice(offset, offset + PAGE_SIZE);
  const state: BoardState = { query, view: viewMode, page };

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
                {item.contents.length > 100
                  ? item.contents.slice(0, 100) + "..."
                  : item.contents}
              </p>
            </div>
            <div className="flex justify-between items-center text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
              <div className="flex items-center gap-1">
                <span>{item.author}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {item.date}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <Eye size={12} />
                  {item.views}
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle size={12} />
                  {item.comments}
                </span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );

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
            <th className="px-4 py-3 text-left font-medium text-gray-600 w-24">
              작성자
            </th>
            <th className="px-4 py-3 text-left font-medium text-gray-600 w-28">
              날짜
            </th>
            <th className="px-4 py-3 text-center font-medium text-gray-600 w-16">
              조회
            </th>
            <th className="px-4 py-3 text-center font-medium text-gray-600 w-16">
              댓글
            </th>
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
              <td className="px-4 py-3 text-gray-600 text-sm">{item.author}</td>
              <td className="px-4 py-3 text-gray-600 text-sm">{item.date}</td>
              <td className="px-4 py-3 text-gray-600 text-sm text-center">
                {item.views}
              </td>
              <td className="px-4 py-3 text-gray-600 text-sm text-center">
                {item.comments}
              </td>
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
