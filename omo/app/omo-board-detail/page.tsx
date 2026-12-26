import { cache } from "react";
import Link from "next/link";
import { Sticker } from "lucide-react";
import { BoardReturnLink } from "@/components/board-return-link";
import { boardHref } from "@/lib/board";
import { readPost } from "@/lib/posts";

type Props = {
  searchParams: Record<string, string | string[] | undefined>;
};

const findPost = cache((index: Props["searchParams"]["index"]) =>
  typeof index === "string" ? readPost(index) : undefined
);

export function generateMetadata({ searchParams }: Props) {
  const post = findPost(searchParams.index);
  return post
    ? { title: `${post.title} | OMO`, description: post.text.slice(0, 160) }
    : { robots: { index: false } };
}

export default function OmoBoardDetail({ searchParams }: Props) {
  const post = findPost(searchParams.index);
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : (value ?? "");
  };
  const page = Number(first("page"));
  const href = boardHref({
    query: first("q"),
    tag: first("tag"),
    view: first("view") === "list" ? "list" : "card",
    page: Number.isSafeInteger(page) ? page : 1,
  });

  return (
    <main className="bg-[#ffdada] w-full h-full overflow-y-auto">
      <div className="p-4">
        <BoardReturnLink href={href} />
      </div>
      {post ? (
        <article className="w-full p-8 break-words [&_h1]:m-0 [&_h1]:h-auto [&_h1]:w-auto [&_h1]:border-0">
          <h1>{post.title}</h1>
          <div className="flex flex-wrap items-center gap-2 my-4">
            {post.author && <span>{post.author}</span>}
            {post.date && <time dateTime={post.date}>{post.date}</time>}
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={boardHref({ query: "", tag, page: 1, view: "card" })}
              >
                #{tag}
              </Link>
            ))}
          </div>
          {/* markdown-it escapes raw HTML. Only render its output here. */}
          <div
            className="space-y-4 [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto [&_ol]:list-decimal [&_ul]:list-disc [&_li]:[list-style:inherit] [&_ul]:pl-6 [&_ol]:pl-6 [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />
        </article>
      ) : (
        <div className="p-8 flex flex-col justify-center items-center w-full h-full">
          <Sticker size={50} />
          <p className="text-center">게시글을 찾을 수 없습니다.</p>
        </div>
      )}
    </main>
  );
}
