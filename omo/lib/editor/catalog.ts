import { createHash, randomUUID } from "node:crypto";
import { readTags, type Post } from "../posts";
import { renderBody } from "../markdown";
import { issue, type Article, type RecordEntry } from "./fields";

export class EditorError extends Error {
  constructor(readonly status: number) {
    super("Editor request failed");
  }
}

export function baseRecords(posts: Post[]): RecordEntry[] {
  return posts.map(({ index, title, body, tags, date, author }) => {
    const article = { index, title, body, tags, date, author };
    return {
      ...article,
      version: createHash("sha256")
        .update(JSON.stringify(article))
        .digest("hex"),
      archived: false,
    };
  });
}
export function merge(base: RecordEntry[], changes: RecordEntry[]) {
  const all = new Map(base.map((item) => [item.index, item]));
  for (const item of changes) all.set(item.index, item);
  return Array.from(all.values()).sort(
    (a, b) =>
      (b.date ?? "").localeCompare(a.date ?? "") ||
      a.index.localeCompare(b.index, "ko", { numeric: true })
  );
}

export function publicPosts(
  base: RecordEntry[],
  changes: RecordEntry[]
): Post[] {
  return merge(base, changes)
    .filter((post) => !post.archived)
    .map(({ index, title, body, author, date, tags }) => ({
      index,
      title,
      body,
      author,
      date,
      tags,
      ...renderBody(body),
    }));
}
function object(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}
function parseEntry(input: unknown): Article {
  if (!object(input)) throw new EditorError(400);
  const { index, title, body, tags, date, author } = input;
  if (
    typeof index !== "string" ||
    typeof title !== "string" ||
    typeof body !== "string" ||
    !Array.isArray(tags) ||
    !tags.every((t) => typeof t === "string") ||
    (date !== undefined && typeof date !== "string") ||
    (author !== undefined && typeof author !== "string")
  )
    throw new EditorError(400);
  const entry = {
    index,
    title: title.trim(),
    body,
    tags,
    date: date || undefined,
    author: author?.trim() || undefined,
  };
  if (issue(entry)) throw new EditorError(400);
  return { ...entry, tags: readTags(tags) };
}

export function applyPublication(
  base: RecordEntry[],
  changes: RecordEntry[],
  input: unknown
): RecordEntry[] {
  if (!object(input)) throw new EditorError(400);
  const { action, version } = input;
  if (action !== "publish" && action !== "archive" && action !== "restore")
    throw new EditorError(400);
  if (
    typeof version !== "string" &&
    !(action === "publish" && version === null)
  )
    throw new EditorError(400);
  const entry = action === "publish" ? parseEntry(input.entry) : null;
  const index = entry?.index ?? input.index;
  if (typeof index !== "string" || !index) throw new EditorError(400);
  const current =
    changes.find((p) => p.index === index) ??
    base.find((p) => p.index === index);
  if (
    (current?.version ?? null) !== version ||
    (!current && !entry) ||
    (current && current.archived !== (action === "restore"))
  )
    throw new EditorError(409);
  const result: RecordEntry = {
    ...(entry ?? current!),
    archived: action === "archive",
    version: randomUUID(),
  };
  return [result, ...changes.filter((p) => p.index !== index)];
}
