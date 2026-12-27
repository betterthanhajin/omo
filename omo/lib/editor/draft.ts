import { type Article, type Draft, today } from "./fields";

export function exportMarkdown({
  title,
  index,
  body,
  tags,
  date,
  author,
}: Article) {
  const fields = [
    "---",
    "title: " + JSON.stringify(title),
    "tags: " + JSON.stringify(tags),
    "slug: " + JSON.stringify(index),
  ];
  if (author) fields.push("author: " + JSON.stringify(author));
  if (date) fields.push("date: " + JSON.stringify(date));
  return [...fields, "draft: true", "---", body].join("\n");
}

export async function importMarkdown(source: string): Promise<Article> {
  const clean = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = clean.split("\n");
  const end = lines.indexOf("---", 1);
  const front = lines[0] === "---" && end > 0;
  const meta = front
    ? (await import("yaml")).parse(lines.slice(1, end).join("\n"), {
        maxAliasCount: 0,
      })
    : {};
  const body = front ? lines.slice(end + 1).join("\n") : clean;
  if (
    !meta ||
    typeof meta !== "object" ||
    Array.isArray(meta) ||
    body.length > 60000 ||
    (meta.tags !== undefined &&
      (!Array.isArray(meta.tags) ||
        !meta.tags.every((t: unknown) => typeof t === "string")))
  )
    throw Error("invalid file");
  const value = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    title: value(meta.title),
    body,
    index: value(meta.slug),
    tags: meta.tags ?? [],
    author: value(meta.author),
    date: value(meta.date) || today(),
  };
}

const prefix = "omo.draft.v1.";
export function loadDrafts() {
  const records: Draft[] = [];
  let damaged = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const d = JSON.parse(localStorage.getItem(key)!);
      if (
        key !== prefix + d.id ||
        typeof d.id !== "string" ||
        typeof d.title !== "string" ||
        typeof d.index !== "string" ||
        typeof d.body !== "string" ||
        !Array.isArray(d.tags) ||
        !d.tags.every((t: unknown) => typeof t === "string") ||
        !Number.isFinite(d.updated) ||
        (d.version !== null && typeof d.version !== "string") ||
        (d.date !== undefined && typeof d.date !== "string") ||
        (d.author !== undefined && typeof d.author !== "string")
      )
        throw Error();
      records.push(d);
    } catch {
      damaged++;
    }
  }
  return { records: records.sort((a, b) => b.updated - a.updated), damaged };
}
export function persist(draft: Draft, previous: number, remove = false) {
  const key = prefix + draft.id;
  const stored = localStorage.getItem(key);
  if ((stored ? JSON.parse(stored).updated : 0) !== previous)
    throw Error("Draft changed");
  if (remove) localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(draft));
}
