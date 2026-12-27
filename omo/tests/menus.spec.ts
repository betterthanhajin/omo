import { showNotes } from "./guestbook-fixture";
import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 320, height: 700 },
  hasTouch: true,
  reducedMotion: "reduce",
});
for (const [path, title] of [
  ["guestbook", "방명록"],
  ["game", "캔 놀이터"],
  ["road-map", "로드맵"],
  ["space", "별빛 정원"],
]) {
  test(
    path + " uses the studio shell and fits a narrow screen",
    async ({ page }) => {
      await page.goto("/" + path);
      await expect(page.getByRole("link", { name: "omo 홈" })).toBeVisible();
      await expect(
        page.getByRole("heading", { name: title, exact: true })
      ).toBeVisible();
      await expect(page.getByRole("main")).toHaveCSS(
        "background-color",
        "rgb(18, 19, 38)"
      );
      const overflow = await page.evaluate(() => {
        const main = document.querySelector("main")!;
        return main.scrollWidth - main.clientWidth;
      });
      expect(overflow).toBe(0);
      await page.getByRole("button", { name: "메뉴 열기" }).click();
      const nav = page.getByRole("navigation", { name: "메인 메뉴" });
      await expect(nav.getByRole("link")).toHaveCount(5);
      await expect(nav.locator('[aria-current="page"]')).toHaveAttribute(
        "href",
        "/" + path
      );
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "메뉴 열기" })
      ).toBeFocused();
    }
  );
}
test("guestbook changes survive reload and author deletion", async ({
  page,
}) => {
  await page.goto("/guestbook");
  const input = page.getByPlaceholder("새 메모 작성하기...");
  await input.fill("테스트 메모");
  await input.press("Enter");
  await page.getByText("테스트 메모", { exact: true }).click();
  const editing = page.getByRole("textbox", { name: "메모 편집" });
  await editing.fill("수정한 메모");
  await page.getByRole("button", { name: "수정 저장" }).click();
  await expect(page.getByText("수정한 메모", { exact: true })).toBeVisible();
  await page.reload();
  const card = page.getByRole("listitem").filter({ hasText: "수정한 메모" });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "메모 삭제" }).click();
  await card.getByRole("button", { name: "삭제 확인" }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(input).toBeEnabled();
  await expect(page.getByText("수정한 메모", { exact: true })).toHaveCount(0);
});
test("game controls change counts and preserve selections across modes", async ({
  page,
}) => {
  await page.goto("/game");
  const range = page.getByRole("slider");
  await range.fill("8");
  await page.getByRole("button", { name: "적용", exact: true }).click();
  const cans = page.getByRole("button", { name: /캔 [0-9]+/ });
  await expect(cans).toHaveCount(8);
  await cans.first().click();
  await expect(cans.first()).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "자유 배치 모드" }).click();
  await page.getByRole("button", { name: "애니메이션 변경" }).click();
  await page.getByRole("button", { name: "선택 삭제 (1)" }).click();
  await expect(cans).toHaveCount(7);
  await page.getByRole("button", { name: "리셋" }).click();
  await expect(cans).toHaveCount(8);
});
test("the chosen light theme follows navigation and reload", async ({
  page,
}) => {
  await page.goto("/guestbook");
  const toggle = page.getByRole("button", { name: "다크 모드" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await page.getByRole("link", { name: "omo 홈" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "작업 노트" }).click();
  await page.reload();
  await expect(page.getByRole("main")).toHaveCSS("color-scheme", "light");
});

test("reorder guestbook notes with the grip or arrow keys", async ({
  page,
}) => {
  await showNotes(page);
  await page.goto("/guestbook");
  const grip = page.getByRole("button", { name: "1번 메모 이동", exact: true });
  const notes = page.getByRole("listitem");
  await grip.dragTo(notes.nth(1));
  await expect(notes.nth(1)).toContainText("첫 번째 메모");
  await grip.press("ArrowLeft");
  await expect(notes.first()).toContainText("첫 번째 메모");
  await grip.press("ArrowDown");
  await expect(notes.nth(2)).toContainText("첫 번째 메모");
  await page.reload();
  await expect(notes.nth(2)).toContainText("첫 번째 메모");
});
test("cans drag and stack without toggling selection", async ({ page }) => {
  await page.goto("/game");
  const cans = page.getByRole("button", { name: /캔 [0-9]+/ });
  const first = cans.first(),
    second = cans.nth(1);
  await first.scrollIntoViewIfNeeded();
  const a = (await first.boundingBox())!;
  const b = (await second.boundingBox())!;
  await page.mouse.move(a.x + 32, a.y + 40);
  await page.mouse.down();
  await page.mouse.move(b.x + 32, b.y + 40, { steps: 15 });
  await page.mouse.up();
  await expect
    .poll(async () =>
      Math.round(Math.abs((await first.boundingBox())!.x - b.x))
    )
    .toBe(10);
  await expect(first).toHaveAttribute("aria-pressed", "false");
  const stacked = await first.boundingBox();
  await cans.nth(2).click();
  await page.getByRole("button", { name: "선택 삭제 (1)" }).click();
  await expect(cans).toHaveCount(31);
  expect((await first.boundingBox())!.x).toBeCloseTo(stacked!.x);
  await page.getByRole("button", { name: "자유 배치 모드" }).click();
  await page.getByRole("button", { name: "그리드 모드" }).click();
  expect((await first.boundingBox())!.x).toBeCloseTo(stacked!.x);
});
test("the star garden draws a star when tapped with motion disabled", async ({
  page,
}) => {
  await page.goto("/space");
  const sky = page.getByRole("button", { name: "밤하늘에 별 띄우기" });
  await expect
    .poll(() => sky.evaluate((node) => (node as HTMLCanvasElement).width))
    .toBe(320);
  const pixels = () =>
    sky.evaluate((node) => (node as HTMLCanvasElement).toDataURL());
  const before = await pixels();
  await sky.tap({ position: { x: 100, y: 100 } });
  expect(await pixels()).not.toEqual(before);
});
