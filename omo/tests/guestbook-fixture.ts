import type { Page } from "@playwright/test";
export async function showNotes(page: Page) {
  await page.route("**/api/guestbook", (route) =>
    route.fulfill({
      json: {
        mode: "shared",
        notes: Array.from({ length: 12 }, (_, i) => ({
          id: i + 1,
          content:
            (i === 0 ? "첫 번째" : i === 11 ? "열두번째" : String(i + 1)) +
            " 메모",
          version: 1,
          mine: false,
        })),
      },
    })
  );
}
