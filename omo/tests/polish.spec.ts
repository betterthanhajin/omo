import { expect, test } from "@playwright/test";

test("wide screens have a single direct menu and stable logo position", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/board");
  const nav = page.getByRole("navigation", { name: "메인 메뉴" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "메뉴 열기" })).toBeHidden();
  const mark = page.getByRole("link", { name: "omo 홈" });
  const x = (await mark.boundingBox())!.x;
  for (const [label, path] of [
    ["방명록", "/guestbook"],
    ["캔 놀이터", "/game"],
    ["로드맵", "/road-map"],
    ["별빛 정원", "/space"],
    ["작업 노트", "/board"],
  ]) {
    await nav.getByRole("link", { name: new RegExp(label) }).click();
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute(
      "href",
      path
    );
    await expect(
      page.getByRole("heading", { name: new RegExp(label), level: 1 })
    ).toBeVisible();
    expect((await mark.boundingBox())!.x).toBeCloseTo(x);
  }
});

test("widening an open phone menu releases the dialog and its focus trap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/guestbook");
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "메인 메뉴" })
    .getByRole("link", { name: /로드맵/ })
    .click();
  await expect(page).toHaveURL(/road-map$/);
});

test("a search can be cleared without closing the panel or losing the tag", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/board?q=nomatch&tag=React");
  await expect(page.getByRole("status")).toBeVisible();
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "#React", exact: true })
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: /react hook/ })).toBeVisible();
});

test("search and article tags are at least 44px tall on phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/board?search=1");
  for (const locator of [
    page.getByRole("button", { name: "#React", exact: true }),
    page.getByRole("button", { name: "다음 페이지" }),
    page.getByRole("link", { name: "검색 닫기" }),
  ]) {
    expect((await locator.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.goto("/omo-board-detail?index=2");
  expect(
    (await page
      .getByRole("link", { name: "#React", exact: true })
      .boundingBox())!.height
  ).toBeGreaterThanOrEqual(44);
});

test("tablet layouts align the wordmark across the board and other screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1000 });
  await page.goto("/board");
  const mark = page.getByRole("link", { name: "omo 홈" });
  const left = (await mark.boundingBox())!.x;
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("link", { name: /방명록/ }).click();
  await expect(page.getByRole("heading", { name: "방명록" })).toBeVisible();
  expect((await mark.boundingBox())!.x).toBeCloseTo(left);
});
