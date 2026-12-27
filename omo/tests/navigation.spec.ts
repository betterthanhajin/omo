import { showNotes } from "./guestbook-fixture";
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

for (const [path, selector] of [
  ["/board", 'h1:text-matches("작업 노트")'],
  ["/guestbook", 'input[placeholder="새 메모 작성하기..."]'],
  ["/game", 'input[type="range"]'],
  ["/road-map", "button:text-is('분류')"],
  ["/space", "canvas"],
]) {
  test(`direct link to ${path} opens its own screen`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator(selector)).toBeVisible();
  });
}

test("home, menu, theme and switch work together", async ({ page }) => {
  await page.goto("/intro");
  await page.getByRole("link", { name: "게시판 열기" }).tap();
  await expect(page.getByRole("heading", { name: /작업 노트/ })).toBeVisible();
  const menu = page.getByRole("button", { name: "메뉴 열기" });
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("link", { name: "omo-space" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  const theme = page.getByRole("button", { name: "다크 모드" });
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await theme.click();
  await page.reload();
  await expect(page.getByRole("button", { name: "다크 모드" })).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  const toggle = page.getByRole("checkbox");
  await toggle.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByRole("heading", { name: /작업 노트/ })).toBeVisible();
});

for (const mode of ["card", "list"]) {
  test(`filtered ${mode} opens the matching post and restores search`, async ({
    page,
  }) => {
    await page.goto("/board");
    await page.getByRole("button", { name: "글 검색" }).click();
    const search = page.getByRole("searchbox");
    await search.fill("Redux");
    if (mode === "list")
      await page.getByRole("button", { name: "리스트 보기" }).click();
    const title = "redux를 사용하는 이유";
    await page.getByText(title, { exact: true }).click();
    await expect(
      page.getByRole("heading", { name: title, level: 1 })
    ).toBeVisible();
    await expect(page).toHaveURL(/omo-board-detail\?index=5/);
    if (mode === "list") {
      await page.goBack();
    } else {
      await page.reload();
      await page.getByRole("link", { name: "목록", exact: true }).click();
    }
    await expect(search).toHaveValue("Redux");
    await expect(
      page.getByRole("link", { name: new RegExp(title) })
    ).toBeVisible();
  });
}

test("empty searches and invalid article links have a way back", async ({
  page,
}) => {
  await page.goto("/omo-board-detail?index=999");
  await expect(page.getByText("게시글을 찾을 수 없습니다.")).toBeVisible();
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await page.getByRole("button", { name: "글 검색" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("no-such-post");
  await expect(page.getByRole("status")).toBeVisible();
  await search.fill("   reDuX  ");
  await expect(
    page.getByRole("link", { name: /redux를 사용하는 이유/ })
  ).toBeVisible();
});

test("page two is reachable, survives a reload and resets on search", async ({
  page,
}) => {
  await page.goto("/board");
  await page.getByRole("button", { name: "글 검색" }).click();
  const firstPost = page.locator('a[href^="/omo-board-detail?"]').first();
  const postId = async () =>
    new URL(
      (await firstPost.getAttribute("href"))!,
      page.url()
    ).searchParams.get("index");
  const firstId = await postId();
  const secondPage = page.getByRole("button", { name: "2", exact: true });
  await secondPage.click();
  await expect(page).toHaveURL(/page=2$/);
  await expect(secondPage).toHaveAttribute("aria-current", "page");
  const secondId = await postId();
  expect(secondId).not.toBe(firstId);
  await page.reload();
  await expect(secondPage).toHaveAttribute("aria-current", "page");
  expect(await postId()).toBe(secondId);
  await page.getByRole("searchbox").fill("props");
  await expect(
    page.getByText("props를 통해 컴포넌트에게 값 전달하기")
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "2", exact: true })
  ).toHaveCount(0);
});

test("the last guestbook note is reachable by scrolling the page", async ({
  page,
}) => {
  await showNotes(page);
  await page.goto("/guestbook");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "방명록" })).toBeInViewport({
    ratio: 0.95,
  });
  await expect(page.getByText("열두번째 메모")).toBeVisible();
  await main.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(page.getByText("열두번째 메모")).toBeInViewport();
});

test("leaving space detaches the canvas from window resize events", async ({
  page,
}) => {
  await page.goto("/space");
  const canvas = await page.locator("canvas").elementHandle();
  await expect
    .poll(() =>
      canvas.evaluate((element) => (element as HTMLCanvasElement).width)
    )
    .toBe(390);
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("link", { name: "omo-board" }).click();
  await expect(page.getByRole("heading", { name: /작업 노트/ })).toBeVisible();
  await page.setViewportSize({ width: 640, height: 800 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  expect(
    await canvas.evaluate((element) => (element as HTMLCanvasElement).width)
  ).toBe(390);
});

test("selecting a can does not request missing sound files", async ({
  page,
}) => {
  const missing: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "media") missing.push(request.url());
  });
  await page.goto("/game");
  // A randomly bouncing can never meets Playwright's stable-position check.
  await page.addStyleTag({ content: "main * { animation: none !important; }" });
  await page.getByText("CAMPBELLS", { exact: true }).first().click();
  await expect(
    page.getByRole("button", { name: "선택 삭제 (1)" })
  ).toBeEnabled();
  expect(missing).toEqual([]);
});

test("roadmap skill shortcuts select the corresponding circle", async ({
  page,
}) => {
  await page.goto("/road-map");
  await page.getByRole("button", { name: "Spring MVC" }).click();
  await expect(
    page.getByText("Spring module implementing the MVC architectural pattern")
  ).toBeInViewport();
});

test("the site icon is served", async ({ page }) => {
  await page.goto("/board");
  const href = await page
    .locator('link[rel="icon"]')
    .first()
    .getAttribute("href");
  const response = await page.request.get(href!);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toMatch(/^image\//);
});

test("opening the board again clears the search field as well as the filter", async ({
  page,
}) => {
  await page.goto("/board");
  await page.getByRole("button", { name: "글 검색" }).click();
  const search = page.getByRole("searchbox");
  await search.pressSequentially("Redux");
  await expect(page).toHaveURL(/q=Redux$/);
  await expect(search).toHaveValue("Redux");
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("link", { name: "omo-board" }).click();
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByRole("heading", { name: /작업 노트/ })).toBeVisible();
  await page.getByRole("button", { name: "글 검색" }).click();
  await expect(search).toHaveValue("");
});

test("returning from a post does not add a duplicate list to history", async ({
  page,
}) => {
  await page.goto("/guestbook");
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("link", { name: "omo-board" }).click();
  await page.locator('a[href^="/omo-board-detail?"]').first().click();
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await expect(page.getByRole("heading", { name: /작업 노트/ })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/guestbook$/);
});

test("keyboard focus stays in the open menu", async ({ page }) => {
  await page.goto("/board");
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  const close = page.getByRole("button", { name: "메뉴 닫기" });
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("link", { name: "omo-space" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
});
