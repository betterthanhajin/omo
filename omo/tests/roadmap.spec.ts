import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

for (const width of [320, 390]) {
  test(`roadmap controls fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/road-map");

    const controls = page.getByRole("button", {
      name: /^(Default Mode|By Category|By Level|Timeline|Glow On|기본|분류|레벨|타임라인|발광 효과)$/,
    });
    await expect(controls).toHaveCount(5);
    for (const button of await controls.all()) {
      await expect(button).toBeInViewport({ ratio: 0.98 });
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(width);
  });
}

test("arranging skills groups Vue.js with frontend and exposes levels and timelines", async ({
  page,
}) => {
  await page.goto("/road-map");
  await page.getByRole("button", { name: "분류", exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Frontend", exact: true })
      .getByRole("radio", { name: "Vue.js" })
  ).toBeVisible();

  await page.getByRole("button", { name: "레벨", exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Level 5" })
      .getByRole("radio", { name: "Internet" })
  ).toBeVisible();

  await page.getByRole("button", { name: "타임라인", exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "1년", exact: true })
      .getByRole("radio", { name: "Spring MVC" })
  ).toBeVisible();

  await page.getByRole("button", { name: "다음 보기", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "기본", exact: true })
  ).toHaveAttribute("aria-pressed", "true");
});

test("skill shortcuts highlight their map node and close with focus restored", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/road-map");

  const shortcut = page.getByRole("button", {
    name: "Spring MVC",
    exact: true,
  });
  await shortcut.click();
  await expect(page.getByRole("radio", { name: "Spring MVC" })).toBeChecked();

  const details = page.getByRole("region", { name: "Spring MVC" });
  await expect(
    details.getByText(
      "Spring module implementing the MVC architectural pattern"
    )
  ).toBeInViewport();
  await details.getByRole("button", { name: "닫기" }).click();
  await expect(details).toBeHidden();
  await expect(
    page.getByRole("radio", { name: "Spring MVC" })
  ).not.toBeChecked();
  await expect(shortcut).toBeFocused();
});

test("selecting a skill on the map opens its details and Escape restores the node", async ({
  page,
}) => {
  await page.goto("/road-map");
  const backend = page.getByRole("group", { name: "Backend", exact: true });
  const node = backend.getByRole("radio", { name: "Spring Boot" });
  await node.click();
  await expect(node).toBeChecked();

  const details = page.getByRole("region", { name: "Spring Boot" });
  await expect(
    details.getByText("Java-based framework for building web applications")
  ).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(details).toBeHidden();
  await expect(node).toBeFocused();
});

test("roadmap effects toggle independently of the active arrangement", async ({
  page,
}) => {
  await page.goto("/road-map");
  const effects = page.getByRole("button", { name: "발광 효과" });
  const levels = page.getByRole("button", { name: "레벨", exact: true });

  await expect(effects).toHaveAttribute("aria-pressed", "false");
  await effects.click();
  await levels.click();
  await expect(effects).toHaveAttribute("aria-pressed", "true");
  await effects.click();
  await expect(levels).toHaveAttribute("aria-pressed", "true");
  await expect(effects).toHaveAttribute("aria-pressed", "false");
});
