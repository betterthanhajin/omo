import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("aiming and dropping until the case is empty leaves capsule progress intact", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#spin").tap();
  await page.locator("#result .close").tap();
  await page.getByRole("button", { name: "인형뽑기", exact: true }).tap();
  const pad = page.locator("#claw-pad");
  const drop = page.getByRole("button", { name: "집게 내리기", exact: true });
  await expect(pad).toBeVisible();
  await pad.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await drop.tap();
  await expect(page.locator("#aim-hint")).toContainText("미끄러");
  const positions = [0, -1.58, 1.58, -0.82, 0.82];
  for (const [i, x] of positions.entries()) {
    await pad.focus();
    await page.keyboard.press("Home");
    if (i >= 3) for (let j = 0; j < 5; j++) await page.keyboard.press("ArrowUp");
    for (let j = 0; j < Math.round(Math.abs(x) / 0.25); j++)
      await page.keyboard.press(x > 0 ? "ArrowRight" : "ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(page.locator("#claw-score")).toContainText(i + 1 + " / 5");
    await page.locator("#grab").tap();
  }
  await expect(page.locator("#claw-score")).toContainText("0 / 5");
  await page.getByRole("button", { name: "캡슐 뽑기", exact: true }).tap();
  await expect(page.locator("#counter")).toContainText("1 / 30");
});

test("a real-time catch can only score once, even with rapid input and a reload", async ({ page }) => {
  await page.goto("/#claw");
  const grab = page.locator("#grab");
  await grab.tap();
  await expect(grab).toBeDisabled();
  await page.keyboard.press("Enter");
  await expect(page.locator("#claw-score")).toContainText("1 / 5", { timeout: 9500 });
  await page.reload();
  await expect(page.locator("#claw-score")).toContainText("1 / 5");
  await page.locator("#catalog").tap();
  await page.locator("#album .close").tap();
  await expect(page.locator("#claw-pad")).toBeVisible();
  await expect(grab).toBeEnabled();
});

test("tap a back-row plush, then drag the claw to a different friend", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#claw");
  const pad = page.locator("#claw-pad");
  const grab = page.locator("#grab");
  await expect(pad).toBeVisible();
  const box = (await pad.boundingBox())!;
  const point = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;
  await page.touchscreen.tap(...point(0.605, 0.56));
  await expect(page.locator("#aim-hint")).toContainText("삐약이");
  await grab.tap();
  await expect(page.getByRole("heading", { name: /삐약이/ })).toBeVisible();
  await grab.tap();
  // The claw parks in front of the toys. An unaimed retry must not award another plush.
  await grab.tap();
  await expect(page.locator("#claw-score")).toContainText("1 / 5");
  await expect(page.locator("#aim-hint")).toContainText("빈손");
  await page.mouse.move(...point(0.5, 0.41));
  await page.mouse.down();
  await page.mouse.move(...point(0.7, 0.31), { steps: 5 });
  await page.mouse.up();
  await expect(page.locator("#aim-hint")).toContainText("콩개구리");
  await page.touchscreen.tap(...point(0.715, 0.785));
  await expect(page.locator("#claw-score")).toContainText("2 / 5");
  await expect(page.getByRole("heading", { name: /콩개구리/ })).toBeVisible();
});

test("holding the red joystick moves the carriage and releasing it stops the motor", async ({ page }) => {
  await page.clock.install();
  await page.goto("/#claw");
  const pad = page.locator("#claw-pad");
  await expect(pad).toBeVisible();
  const box = (await pad.boundingBox())!;
  const leverX = box.x + 0.244 * box.width;
  const leverY = box.y + 0.738 * box.height;
  await page.clock.pauseAt(new Date(Date.now() + 5000));
  await page.mouse.move(leverX, leverY);
  await page.mouse.down();
  await page.mouse.move(leverX + 48, leverY);
  for (let i = 0; i < 9; i++) await page.clock.fastForward(72);
  const hint = page.locator("#aim-hint");
  await expect(hint).toContainText("콩개구리");
  await page.mouse.move(leverX - 48, leverY);
  for (let i = 0; i < 9; i++) await page.clock.fastForward(72);
  await page.mouse.up();
  await page.clock.fastForward(1000);
  await expect(hint).toContainText("꾹잠이");
  await pad.press("Enter");
  await page.clock.fastForward(5500);
  await expect(page.locator("#machine-title")).toContainText("꾹잠이");
  await expect(page.locator("#claw-score")).toContainText("1 / 5");
});
