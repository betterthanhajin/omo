import { cache } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BoardReturnLink } from "@/components/board-return-link";
import { Wordmark, StudioScene } from "@/components/studio/art";
import { SaveButton } from "@/components/studio/save-button";
import s from "@/components/studio/studio.module.css";
import { boardHref, boardState } from "@/lib/board";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { readerCatalog } from "@/lib/editor/store";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const findPost = cache(async (index: Params["index"]) => {
  if (typeof index !== "string") return {};
  const posts = await readerCatalog(index).catch(() => null);
  if (!posts) return { unavailable: true };
  const pos = posts.findIndex((p) => p.index === index.normalize("NFC"));
  if (pos < 0) return {};
  return {
    post: posts[pos],
    next: posts.length > 1 ? posts[(pos + 1) % posts.length] : undefined,
  };
});

export async function generateMetadata({ searchParams }: Props) {
  const { post } = await findPost((await searchParams).index);
  return post
    ? { title: post.title + " | OMO", description: post.text.slice(0, 160) }
    : { robots: { index: false } };
}

export default async function OmoBoardDetail({ searchParams }: Props) {
  const params = await searchParams;
  const { post, next, unavailable } = await findPost(params.index);
  if (unavailable) return <CatalogUnavailable />;
  const state = boardState((key) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  });
  return (
    <main className={s.studio}>
      <div className={s.reading}>
        <header className={s.readerNav}>
          <BoardReturnLink href={boardHref(state)} />
          <Wordmark />
          {post && <SaveButton key={post.index} id={post.index} />}
        </header>
        {post ? (
          <>
            <article className={s.reader}>
              <div className={s.tags}>
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={boardHref({ query: "", tag, view: "card", page: 1 })}
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
              <h1>{post.title}</h1>
              {(post.author || post.date) && (
                <div className={s.byline}>
                  {post.author}{" "}
                  {post.date && <time dateTime={post.date}>{post.date}</time>}
                </div>
              )}
              {/* markdown-it escapes raw HTML before rendering the post. */}
              <div
                className={s.prose}
                dangerouslySetInnerHTML={{ __html: post.html }}
              />
              <StudioScene />
            </article>
            {next && (
              <Link
                className={s.next}
                href={boardHref(state, next.index)}
                replace
              >
                <span>
                  다음 글<strong>{next.title}</strong>
                </span>
                <ArrowRight size={22} />
              </Link>
            )}
          </>
        ) : (
          <p role="status">게시글을 찾을 수 없습니다.</p>
        )}
      </div>
    </main>
  );
}
