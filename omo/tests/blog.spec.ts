import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("selecting a tag resets pagination and keeps the filter across a post visit", async ({
  page,
}) => {
  await page.goto("/board?page=2&view=list");
  const react = page.getByRole("button", { name: "#React", exact: true });
  await react.click();
  await expect(page).toHaveURL(/\/board\?tag=React&view=list$/);
  await expect(react).toHaveAttribute("aria-pressed", "true");
  const rows = page.getByRole("listitem");
  await expect(rows.first()).toContainText("#React");
  await expect(rows.filter({ hasNotText: "#React" })).toHaveCount(0);
  await page.getByRole("searchbox").fill("useState");
  await expect(rows.first()).toContainText("react hook");
  await page.getByRole("link", { name: /react hook/ }).click();
  await expect(page.getByRole("article")).toContainText("useEffect");
  await page.reload();
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await expect(react).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("searchbox")).toHaveValue("useState");
  await expect(rows.first()).toContainText("react hook");
});

test("tags are searchable on their own, with text, or via a shared URL", async ({
  page,
}) => {
  await page.goto("/board?tag=react");
  await expect(
    page.getByRole("button", { name: "#React", exact: true })
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "전체", exact: true }).click();
  const search = page.getByRole("searchbox");
  await search.fill("#인사");
  await expect(page.getByRole("link", { name: /#인사/ }).first()).toBeVisible();
  await search.fill("인사");
  await expect(page.getByRole("link", { name: /#인사/ }).first()).toBeVisible();
  await search.fill("Redux");
  await page.getByRole("button", { name: "#React", exact: true }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await page.getByRole("button", { name: "전체", exact: true }).click();
  await page.getByRole("link", { name: /redux를 사용하는 이유/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "redux를 사용하는 이유"
  );
  await page.getByRole("link", { name: "#Redux", exact: true }).click();
  await expect(page).toHaveURL(/\/board\?tag=Redux$/);
  await expect(
    page.getByRole("link", { name: /#Redux/ }).first()
  ).toBeVisible();
});

test("unknown tags can be cleared and legacy article links still work", async ({
  page,
}) => {
  await page.goto("/board?tag=unknown");
  await expect(page.getByRole("status")).toBeVisible();
  await page.getByRole("button", { name: "전체", exact: true }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(4);
  await page.goto("/omo-board-detail?index=2");
  await expect(page.locator("article h1")).toHaveText(
    "props를 통해 컴포넌트에게 값 전달하기"
  );
  await expect(page.locator("article p")).toContainText("React에서 props는");
  await expect(page.locator("article a", { hasText: "#React" })).toBeVisible();
  await page.goto("/omo-board-detail?index=0&index=1");
  await expect(page.getByText("게시글을 찾을 수 없습니다.")).toBeVisible();
});

test("the article title fits the mobile column without covering tags", async ({
  page,
}) => {
  await page.goto("/omo-board-detail?index=2");
  const title = page.locator("article h1");
  await expect(title).toBeInViewport({ ratio: 0.99 });
  expect(
    await title.evaluate(
      (element) => element.scrollHeight <= element.clientHeight
    )
  ).toBe(true);
});
