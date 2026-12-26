import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import MarkdownIt from "markdown-it";
import { parse } from "yaml";

const markdown = new MarkdownIt({ html: false });

export type PostSummary = {
  index: string;
  title: string;
  tags: string[];
  author?: string;
  date?: string;
  text: string;
};

type Post = PostSummary & { html: string };

function readTags(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("tags must be a list");
  const tags = new Map<string, string>();
  for (const item of value) {
    if (
      typeof item !== "string" ||
      !item.trim() ||
      item.trim().startsWith("#")
    ) {
      throw new Error("tags must be nonempty strings without a leading #");
    }
    const tag = item.trim().normalize("NFC");
    if (!tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag);
  }
  return Array.from(tags.values());
}

function parsePost(index: string, source: string): Post | null {
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/);
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end < 0)
    throw new Error("missing YAML front matter");
  const data = parse(lines.slice(1, end).join("\n"), { maxAliasCount: 0 });
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("expected a YAML mapping");
  }
  const { draft, title, date, author, tags } = data;
  if (draft === true) return null;
  if (draft !== undefined && draft !== false)
    throw new Error("draft must be true or false");
  if (typeof title !== "string" || !title.trim())
    throw new Error("title is required");
  if (author !== undefined && (typeof author !== "string" || !author.trim())) {
    throw new Error("author must be a nonempty string");
  }
  if (
    date !== undefined &&
    (typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date)
  )
    throw new Error("date must be a valid YYYY-MM-DD date");

  const body = lines.slice(end + 1).join("\n");
  if (!body.trim()) throw new Error("post body is empty");

  // Derive both the search text and HTML from the same Markdown tokens.
  const tokens = markdown.parse(body, {});
  const text = tokens
    .map((token) =>
      token.children
        ? token.children
            .map((child) =>
              child.type.endsWith("break") ? " " : child.content
            )
            .join("")
        : token.content
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    index,
    title: title.trim(),
    author: author?.trim(),
    date,
    tags: readTags(tags),
    text,
    html: markdown.renderer.render(tokens, markdown.options, {}),
  };
}

const postDirectory = path.join(process.cwd(), "content/posts");

function loadPosts(directory: string, selected?: string) {
  const posts: Post[] = [];
  const seen = new Set<string>();
  for (const file of readdirSync(directory, { withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith(".md")) continue;
    const index = file.name.slice(0, -3).normalize("NFC");
    if (selected !== undefined && index !== selected) continue;
    try {
      if (!index || seen.has(index))
        throw new Error("invalid or duplicate post ID");
      seen.add(index);
      const post = parsePost(
        index,
        readFileSync(path.join(directory, file.name), "utf8")
      );
      if (post) posts.push(post);
    } catch (error) {
      throw new Error(
        `${file.name}: ${error instanceof Error ? error.message : error}`
      );
    }
  }
  return posts;
}

export function readPost(
  index: string,
  directory = postDirectory
): Post | undefined {
  // Match a known filename rather than constructing a path from a query parameter.
  return loadPosts(directory, index.normalize("NFC"))[0];
}

export function readPosts(directory = postDirectory) {
  return loadPosts(directory).sort(
    (a, b) =>
      (b.date ?? "").localeCompare(a.date ?? "") ||
      a.index.localeCompare(b.index, "ko", { numeric: true })
  );
}

// The deployed Markdown files are immutable for the lifetime of this build.
// Keep edits live in development without reparsing every article on production requests.
let catalog: Post[] | undefined;
export function publishedPosts() {
  if (process.env.NODE_ENV !== "production") return readPosts();
  return (catalog ??= readPosts());
}
