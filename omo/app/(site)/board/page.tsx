import { Suspense } from "react";
import { OmoBoard } from "@/components/omo-board";
import { readPosts } from "@/lib/posts";

export default function BoardPage() {
  const posts = readPosts().map(({ html, ...summary }) => summary);
  return (
    <Suspense>
      <OmoBoard posts={posts} />
    </Suspense>
  );
}
