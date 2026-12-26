import { BoardReturnLink } from "@/components/board-return-link";
import { Sticker } from "lucide-react";
import { boardHref } from "@/lib/board";
import { posts } from "@/lib/posts";

type Props = {
  searchParams: Record<string, string | string[] | undefined>;
};

function findPost({ searchParams }: Props) {
  return posts.find((post) => post.index === searchParams.index);
}

export function generateMetadata(props: Props) {
  const post = findPost(props);
  return post
    ? { title: `${post.title} | OMO`, description: post.contents }
    : { robots: { index: false } };
}

export default function OmoBoardDetail({ searchParams }: Props) {
  const post = findPost({ searchParams });
  const page = Number(searchParams.page);
  const href = boardHref({
    query: typeof searchParams.q === "string" ? searchParams.q : "",
    view: searchParams.view === "list" ? "list" : "card",
    page: Number.isSafeInteger(page) ? page : 1,
  });

  return (
    <main className="bg-[#ffdada] w-full h-full overflow-y-auto">
      <div className="p-4">
        <BoardReturnLink href={href} />
      </div>
      {post ? (
        <article className="w-full p-8">
          <h1>{post.title}</h1>
          <p>{post.contents}</p>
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
