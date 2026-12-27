import { unstable_noStore as noStore } from "next/cache";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { OmoBoard } from "@/components/omo-board";
import { publishedPosts } from "@/lib/posts";
import { readerCatalog } from "@/lib/editor/store";

export default async function BoardPage() {
  publishedPosts(); // Keep build-time validation of the Markdown sources.
  noStore();
  const catalog = await readerCatalog().catch(() => null);
  if (!catalog) return <CatalogUnavailable />;
  const posts = catalog.map(({ index, title, tags, author, date, text }) => ({
    index,
    title,
    tags,
    author,
    date,
    text,
  }));
  return <OmoBoard posts={posts} />;
}
