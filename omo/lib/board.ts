export type BoardState = {
  query: string;
  tag: string;
  view: "card" | "list";
  page: number;
  panel?: "search" | "saved";
};

export function boardState(get: (key: string) => string | null): BoardState {
  const query = get("q") ?? "";
  const tag = get("tag") ?? "";
  const view = get("view") === "list" ? "list" : "card";
  const requested = Number(get("page"));
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  if (get("saved") === "1") {
    return { query: "", tag: "", view: "card", page: 1, panel: "saved" };
  }
  const search =
    query || tag || view === "list" || page > 1 || get("search") === "1";
  return { query, tag, view, page, panel: search ? "search" : undefined };
}

export function boardHref(
  { query, tag, view, page, panel }: BoardState,
  index?: string
) {
  const params = new URLSearchParams();
  if (index !== undefined) params.set("index", index);
  if (query) params.set("q", query);
  if (tag) params.set("tag", tag);
  if (view === "list") params.set("view", view);
  if (page > 1) params.set("page", String(page));
  if (panel === "saved") params.set("saved", "1");
  if (panel === "search" && !query && !tag && view === "card" && page === 1)
    params.set("search", "1");
  const path = index === undefined ? "/board" : "/omo-board-detail";
  return params.size ? `${path}?${params}` : path;
}

export function normalize(value: string) {
  return value.trim().normalize("NFC").toLowerCase();
}

export function groupPosts<T extends { tags: string[] }>(posts: T[]) {
  const groups = new Map<string, { name: string; posts: T[] }>();
  for (const post of posts) {
    const name = post.tags[0] ?? "기타";
    const key = normalize(name);
    if (!groups.has(key)) groups.set(key, { name, posts: [] });
    groups.get(key)!.posts.push(post);
  }
  // Keep introductions and uncategorized notes below the technical topics.
  const priority = (name: string) =>
    name === "기타" ? 2 : name === "인사" ? 1 : 0;
  return Array.from(groups.values()).sort(
    (a, b) => priority(a.name) - priority(b.name)
  );
}
