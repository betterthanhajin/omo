import { test, expect } from "@playwright/test";
import {
  applyPublication,
  publicPosts,
  baseRecords,
} from "../lib/editor/catalog";
import { readPosts } from "../lib/posts";
import { exportMarkdown, importMarkdown } from "../lib/editor/draft";

test("a bundled article can be updated, archived and restored without changing its address or source", () => {
  const original = baseRecords(readPosts());
  const entry = original[0];
  const edited = applyPublication(original, [], {
    action: "publish",
    version: entry.version,
    entry: { ...entry, title: "제목 수정", body: "비공개 전환 대상" },
  });
  expect(
    publicPosts(original, edited).find((p) => p.index === entry.index)?.title
  ).toBe("제목 수정");
  expect(() =>
    applyPublication(original, edited, {
      action: "archive",
      index: entry.index,
      version: entry.version,
    })
  ).toThrow();
  const hidden = applyPublication(original, edited, {
    action: "archive",
    index: entry.index,
    version: edited[0].version,
  });
  expect(JSON.stringify(publicPosts(original, hidden))).not.toContain(
    "비공개 전환 대상"
  );
  expect(
    publicPosts(original, hidden).some((p) => p.index === entry.index)
  ).toBe(false);
  expect(() =>
    applyPublication(original, hidden, {
      action: "publish",
      version: null,
      entry,
    })
  ).toThrow();
  const restored = applyPublication(original, hidden, {
    action: "restore",
    index: entry.index,
    version: hidden[0].version,
  });
  expect(
    publicPosts(original, restored).find((p) => p.index === entry.index)?.title
  ).toBe("제목 수정");
  expect(baseRecords(readPosts())).toEqual(original);
});

test("new posts participate in ordering and safe Markdown search while duplicate slugs conflict", () => {
  const entry = {
    index: "새-글",
    title: "첫 글",
    tags: ["React", "react"],
    body: "## 본문\n<script>alert(1)</script>",
    date: "2026-12-27",
  };
  const change = { entry, action: "publish", version: null };
  const base = baseRecords(readPosts());
  const result = applyPublication(base, [], change);
  expect(publicPosts(base, result)[0]).toMatchObject({
    index: entry.index,
    tags: ["React"],
    html: expect.stringContaining("&lt;script&gt;"),
    text: expect.stringContaining("본문"),
  });
  expect(() => applyPublication(base, result, change)).toThrow();
});
test("portable Markdown exports are private drafts and keep code indentation", async () => {
  const input = {
    title: '블로그: "제목"',
    tags: ["C++", "한글"],
    body: "    code\n\n---\n",
    index: "첫-글",
    date: "2026-12-27",
    author: "작성자",
  };
  const markdown = exportMarkdown(input);
  expect(markdown).toContain("draft: true");
  expect(await importMarkdown(markdown)).toEqual(input);
  expect((await importMarkdown("# 제목\n본문")).body).toContain("본문");
});
