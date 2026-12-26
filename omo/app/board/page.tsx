import { unstable_noStore as noStore } from "next/cache";
import { OmoBoard } from "@/components/omo-board";
import { publishedPosts } from "@/lib/posts";

export default function BoardPage() {
  const posts = publishedPosts().map(({ html, ...summary }) => summary);
  // Validate the catalog during prerendering before opting into per-request filters.
  noStore();
  return <OmoBoard posts={posts} />;
}
