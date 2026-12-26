export type BoardState = {
  query: string;
  view: "card" | "list";
  page: number;
};

export function boardHref({ query, view, page }: BoardState, index?: string) {
  const params = new URLSearchParams();
  if (index !== undefined) params.set("index", index);
  if (query) params.set("q", query);
  if (view === "list") params.set("view", view);
  if (page > 1) params.set("page", String(page));
  const path = index === undefined ? "/board" : "/omo-board-detail";
  return params.size ? `${path}?${params}` : path;
}
