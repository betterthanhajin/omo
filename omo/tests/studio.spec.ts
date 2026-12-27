import { expect, test } from "@playwright/test";
import { groupPosts } from "../lib/board";

test.use({ viewport: { width: 320, height: 700 }, hasTouch: true });

test("topic folders group by the first tag and keep untagged articles", () => {
  const posts = [
    { tags: ["React", "Props"] },
    { tags: [] },
    { tags: ["react"] },
  ];
  expect(groupPosts(posts)).toEqual([
    { name: "React", posts: [posts[0], posts[2]] },
    { name: "기타", posts: [posts[1]] },
  ]);
});

test("home links to the studio, and a collapsed folder can reopen after reading", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("뭐가 나올까?");
  await page.getByRole("link", { name: "작업 노트" }).click();
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByRole("heading", { name: /작업 노트/ })).toBeVisible();
  const scene = page.getByRole("img", { name: /고양이/ });
  await expect(scene).toHaveJSProperty("naturalWidth", 240);
  const all = page.getByRole("button", { name: "모두 펼치기" });
  await all.click();
  await expect(
    page.getByRole("link", { name: "redux를 사용하는 이유" })
  ).toBeVisible();
  await page.getByRole("button", { name: "모두 접기" }).click();
  const folder = page.getByRole("button", { name: /Redux/ });
  await folder.click();
  await page.getByRole("link", { name: "redux를 사용하는 이유" }).click();
  await expect(page.locator("article h1")).toHaveText("redux를 사용하는 이유");
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await expect(folder).toHaveAttribute("aria-expanded", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
});

test("bookmarks survive refresh and saved article links return to the collection", async ({
  page,
}) => {
  await page.goto("/omo-board-detail?index=2");
  const mark = page.getByRole("button", { name: "저장", exact: true });
  await mark.click();
  await page.reload();
  await expect(page.getByRole("button", { name: "저장됨" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await page.getByRole("button", { name: "저장한 글" }).click();
  await expect(page).toHaveURL(/saved=1/);
  await page.getByRole("link", { name: /props를 통해/ }).click();
  await page.getByRole("button", { name: "저장됨" }).click();
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await expect(page).toHaveURL(/saved=1/);
  await expect(page.getByRole("status")).toContainText("저장한 글이 없습니다");
});

test("tag and search navigation still work without browser storage", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"])
      Object.defineProperty(window, key, {
        get() {
          throw new Error("blocked");
        },
      });
  });
  await page.goto("/board");
  await page.getByRole("button", { name: "글 검색" }).click();
  await page.getByRole("searchbox").fill("useState");
  await page.getByRole("link", { name: /react hook/ }).click();
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("저장");
  await page.getByRole("link", { name: "#React", exact: true }).click();
  await expect(page).toHaveURL(/tag=React/);
});

test("a next article is a working direct link and its title matches", async ({
  page,
}) => {
  await page.goto("/omo-board-detail?index=2");
  const next = page.getByRole("link", { name: /다음 글/ });
  const title = await next.locator("strong").innerText();
  await next.click();
  await expect(page.locator("article h1")).toHaveText(title);
});

test("an unreadable bookmark list can be replaced on the next save", async ({
  page,
}) => {
  await page.goto("/board");
  await page.evaluate(() => localStorage.setItem("omo.bookmarks.v1", "{"));
  await page.goto("/omo-board-detail?index=2");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByRole("button", { name: "저장됨" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "저장됨" })).toBeVisible();
});

test("Back closes search in one step and saved posts in one step", async ({
  page,
}) => {
  await page.goto("/board");
  await page.getByRole("button", { name: "글 검색" }).click();
  await page.getByRole("searchbox").pressSequentially("React");
  await page.goBack();
  await expect(page).toHaveURL(/\/board$/);
  await page.getByRole("button", { name: "저장한 글" }).click();
  await expect(page).toHaveURL(/saved=1/);
  await page.goBack();
  await expect(page).toHaveURL(/\/board$/);
});

test("whitespace-only tags leave matching results in the live count", async ({
  page,
}) => {
  await page.goto("/board?q=Redux&tag=%20");
  await expect(
    page.getByRole("link", { name: /redux를 사용하는 이유/ })
  ).toBeVisible();
  await expect(page.locator("h1[aria-live=polite]")).toContainText("검색 결과");
});

test("home serves the capsule machine and a direct board link without a redirect", async ({ request }) => {
  const response = await request.get("/", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('href="/board"');
  expect(html).toContain('id="spin"');
});
