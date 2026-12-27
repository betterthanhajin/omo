export type Article = {
  index: string;
  title: string;
  body: string;
  tags: string[];
  date?: string;
  author?: string;
};
export type RecordEntry = Article & { version: string; archived: boolean };
export type Draft = Article & {
  id: string;
  version: string | null;
  updated: number;
};
export type Change =
  | { action: "publish"; entry: Article; version: string | null }
  | { action: "archive" | "restore"; index: string; version: string };

export function slug(title: string) {
  return title
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}
export function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
}
export function issue(entry: Article) {
  if (!entry.title.trim() || entry.title.length > 160)
    return "제목을 160자 이내로 입력해 주세요.";
  if (!entry.body.trim() || entry.body.length > 60000)
    return "본문을 6만 자 이내로 입력해 주세요.";
  if (!entry.index || entry.index !== slug(entry.index))
    return "글 주소는 한글, 영문 소문자, 숫자를 하이픈으로 연결해 주세요.";
  if (
    entry.tags.length > 12 ||
    entry.tags.some(
      (tag) => !tag.trim() || tag.length > 40 || tag.trim().startsWith("#")
    )
  )
    return "태그는 # 없이 40자 이내로 12개까지 입력해 주세요.";
  if (entry.author && entry.author.length > 60)
    return "작성자 이름은 60자까지 입력할 수 있어요.";
  if (
    entry.date &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
      !Number.isFinite(Date.parse(entry.date)) ||
      new Date(entry.date).toISOString().slice(0, 10) !== entry.date)
  )
    return "날짜를 확인해 주세요.";
  return "";
}
