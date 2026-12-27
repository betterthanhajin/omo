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
