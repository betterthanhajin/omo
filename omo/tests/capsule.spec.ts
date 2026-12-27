import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, reducedMotion: "reduce" });

test("a new prize can be played, reopened from favorites and played again", async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#spin").tap();
  const prize = page.locator("#result[open] #name");
  await expect(prize).toBeVisible();
  const name = await prize.innerText();
  await page.locator("#like").tap();
  await page.locator("#play-button").tap();
  await expect(page.locator("#toy-title")).toHaveText(name);
  await expect(page.locator("#world canvas")).toBeVisible();
  await page.locator("#actions button").first().tap();
  await page.locator("#restart").tap();
  await page.locator("#play .close").tap();
  await page.locator("#again").tap();
  await expect(page.locator("#counter")).toContainText("2 / 30");
  await expect(prize).not.toHaveText(name);
  await page.reload();
  await expect(page.locator("#counter")).toContainText("2 / 30");
  await page.locator("#saved").tap();
  await page.locator("#grid button").tap();
  await page.locator("#play-button").tap();
  await expect(page.locator("#toy-title")).toHaveText(name);
  await page.keyboard.press("Escape");
  await expect(page.locator("#display canvas")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the catalog opens all 30 toys without spending a draw", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#catalog").tap();
  const cards = page.locator("#grid button");
  await expect(cards).toHaveCount(30);
  for (let i = 0; i < 30; i++) {
    await cards.nth(i).tap();
    await page.locator("#play-button").tap();
    await expect(page.locator("#world canvas")).toBeVisible();
    const clue = page.locator("#clue");
    const first = await clue.innerText();
    expect(first).toBeTruthy();
    const fits = await page
      .locator("#play")
      .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight);
    expect(fits, "No clipping for toy " + (i + 1)).toBe(true);
    await page.locator("#actions button").first().tap();
    await page.locator("#restart").tap();
    await expect(clue).toHaveText(first);
    await page.locator("#play .close").tap();
    await page.locator("#result .close").tap();
  }
  await page.locator("#album .close").tap();
  await expect(page.locator("#counter")).toContainText("0 / 30");
  expect(errors).toEqual([]);
});

test("dragging pieces on a phone follows the tray, not empty background taps", async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#catalog").tap();
  const clue = page.locator("#clue");
  const board = page.locator("#world");
  const open = async (id: number) => {
    await page.locator('[data-id="' + (id - 1) + '"]').tap();
    await page.locator("#play-button").tap();
    await expect(board.locator("canvas")).toBeVisible();
  };
  const close = async () => {
    await page.locator("#play .close").tap();
    await page.locator("#result .close").tap();
  };
  async function drag(x: number, y: number, tx = x, ty = y) {
    const b = (await board.boundingBox())!;
    const xy = (x: number, y: number) =>
      [b.x + ((x + 3) * b.width) / 6, b.y + ((3 - y) * b.height) / 6] as const;
    await page.mouse.move(...xy(x, y));
    await page.mouse.down();
    await page.mouse.move(...xy(tx, ty), { steps: 9 });
    await page.mouse.up();
  }
  await open(1);
  await drag(2.67, 2.66);
  await expect(clue).toContainText("왼쪽 O");
  await drag(-1.38, -1.58, -1.65, 0.35);
  await expect(clue).toContainText("팝콘이");
  await drag(1.32, -1.58, -1.65, 0.35);
  await expect(clue).toContainText("소나기");
  await close();
  await open(7);
  await drag(-1.74, 1.83, 0, -1.36);
  await expect(clue).toContainText("뚜껑");
  await drag(0, -0.73);
  await expect(clue).toContainText("사과잼");
  await close();
  await open(13);
  for (const [index, label] of ["당근", "오이", "단무지"].entries()) {
    await expect(page.locator("#actions button").nth(index)).toHaveText(label);
    await drag(0, 2.12 - 0.42 * index, index === 0 ? 1.2 : 0, 0.12 - 0.61 * index);
  }
  await drag(0, -1.63, 0, 1.1);
  await expect(clue).toContainText("웃고");
  await drag(0, 0.3);
  await expect(clue).toContainText("표정");
  await close();
  await open(15);
  await drag(0, 0, 1.3, 0);
  await expect(clue).toContainText("문질");
  await drag(0, -0.43, 0.98, -0.51);
  await expect(clue).toContainText("귀가");
  await drag(0, 0.71, 0, -1.4);
  await expect(clue).toContainText("달팽이");
  expect(errors).toEqual([]);
});
