import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readPost, readPosts } from "../lib/posts";

function fixture() {
  const dir = test.info().outputPath("posts");
  mkdirSync(dir, { recursive: true });
  const put = (file: string, text: string) =>
    writeFileSync(path.join(dir, file), text);
  return { dir, put };
}

test("Markdown files determine order, URL, metadata, search text and safe article HTML", async () => {
  const { dir, put } = fixture();
  put("11.md", "---\ntitle: Eleven\n---\nThird");
  put("2.md", "---\ntitle: Two\n---\nSecond");
  put("older.md", "---\ntitle: Earlier\ndate: 2025-10-01\n---\nEarlier");
  put(
    "한글-제목.md",
    [
      "---",
      "title: Example",
      "author: Writer",
      "date: 2026-02-02",
      "tags: [React, react, C++, 한글]",
      "---",
      "## Subheading",
      "",
      "**bold** [link](/board)",
      "",
      "```ts",
      "const n = 42;",
      "```",
      "",
      "<b>literal</b>",
    ].join("\r\n")
  );
  const posts = readPosts(dir);
  expect(posts.map((post) => post.index)).toEqual([
    "한글-제목",
    "older",
    "2",
    "11",
  ]);
  expect(posts[0]).toMatchObject({
    title: "Example",
    author: "Writer",
    date: "2026-02-02",
    tags: ["React", "C++", "한글"],
  });
  expect(posts[0].text).toContain("bold link");
  expect(posts[0].text).toContain("const n = 42;");
  expect(posts[0].text).not.toContain("**");
  expect(posts[0].html).toContain("<h2>Subheading</h2>");
  expect(posts[0].html).toContain("<strong>bold</strong>");
  expect(posts[0].html).toContain('<a href="/board">link</a>');
  expect(posts[0].html).toContain('<code class="language-ts">');
  expect(posts[0].html).toContain("&lt;b&gt;literal&lt;/b&gt;");
});

test("draft files and non-Markdown files never become published articles", () => {
  const { dir, put } = fixture();
  put("draft.md", "---\ndraft: true\n---\nunpublished");
  put("ignored.txt", "not a post");
  expect(readPosts(dir)).toEqual([]);
});

test("invalid metadata gives the author a filename instead of silently publishing", () => {
  const { dir, put } = fixture();
  for (const fields of [
    "",
    "title: ''",
    "title: OK\ndate: 2025-02-29",
    "title: OK\ntags: React",
    "title: OK\ndraft: 'true'",
    "title: OK\ntags: [1]",
    "title: [",
  ]) {
    put("broken.md", "---\n" + fields + "\n---\nText");
    expect(() => readPosts(dir)).toThrow(/broken\.md/);
  }
});

test("the post command makes a hidden draft and never overwrites an existing file", () => {
  const { dir } = fixture();
  const command = (name: string) =>
    execFileSync(
      process.execPath,
      [path.resolve("scripts/new-post.mjs"), name],
      { cwd: dir, stdio: "pipe" }
    );
  command("새-글");
  const folder = path.join(dir, "content/posts");
  const file = path.join(folder, "새-글.md");
  const text = readFileSync(file, "utf8");
  expect(text).toContain("draft: true");
  expect(readPosts(folder)).toEqual([]);
  writeFileSync(file, text.replace("draft: true", "draft: false") + "\nBody");
  expect(() => command("새-글")).toThrow();
  expect(() => command("../escape")).toThrow();
  expect(readPosts(folder)[0].text).toBe("Body");
});

test("leading whitespace is preserved for a first indented code block", () => {
  const { dir, put } = fixture();
  put("code-first.md", "---\ntitle: Code\n---\n\n    const first = 1;\n");
  expect(readPosts(dir)[0].html).toContain("<pre><code>const first = 1;");
});

test("direct links only parse the selected file and still exclude drafts", () => {
  const { dir, put } = fixture();
  put("one.md", "---\ntitle: One\n---\nFirst");
  put("two.md", "---\ndraft: true\n---\nHidden");
  put("broken.md", "Incomplete front matter for another article");
  expect(readPost("one", dir)?.title).toBe("One");
  expect(readPost("two", dir)).toBeUndefined();
  expect(readPost("missing", dir)).toBeUndefined();
});
