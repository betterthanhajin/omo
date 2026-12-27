import { test, expect } from "@playwright/test";

const url = "/api/guestbook";
test("only the author can modify a public note, stale versions are refused", async ({
  request,
  playwright,
  baseURL,
}) => {
  const reader = await playwright.request.newContext({ baseURL });
  try {
    const start = await request.get(url);
    expect(start.ok()).toBeTruthy();
    expect(start.headers()["cache-control"]).toContain("no-store");
    expect(start.headers()["set-cookie"]).toMatch(/HttpOnly/i);
    await reader.get(url);
    const content = "다른 브라우저에서 읽는 글";
    const published = await request.post(url, { data: { content } });
    expect(published.status()).toBe(201);
    const note = (await published.json()).notes.find(
      (x: { content: string }) => x.content === content
    );
    expect(note.mine).toBe(true);
    const other = (await (await reader.get(url)).json()).notes.find(
      (x: { id: number }) => x.id === note.id
    );
    expect(other).toEqual({ id: note.id, content, version: 1, mine: false });
    const data = { id: note.id, version: 1, content: "변경된 글" };
    expect((await reader.patch(url, { data })).status()).toBe(403);
    expect((await reader.delete(url, { data })).status()).toBe(403);
    expect((await request.patch(url, { data })).status()).toBe(200);
    expect((await request.patch(url, { data })).status()).toBe(409);
    expect((await request.delete(url, { data })).status()).toBe(409);
    expect(
      (await request.delete(url, { data: { ...data, version: 2 } })).status()
    ).toBe(200);
    expect((await (await reader.get(url)).json()).notes).not.toContainEqual(
      expect.objectContaining({ id: note.id })
    );
  } finally {
    await reader.dispose();
  }
});
test("rejects invalid notes and foreign origins before writing", async ({
  request,
}) => {
  await request.get(url);
  for (const content of ["   ", "x".repeat(301), 42]) {
    expect((await request.post(url, { data: { content } })).status()).toBe(400);
  }
  expect(
    (
      await request.post(url, {
        data: { content: "blocked" },
        headers: { Origin: "https://other.example" },
      })
    ).status()
  ).toBe(403);
  expect((await request.post(url, { data: "no json" })).status()).toBe(415);
});
test("parallel submissions survive a later read", async ({ request }) => {
  await request.get(url);
  const labels = Array.from({ length: 3 }, (_, i) => "동시 저장 " + i);
  const results = await Promise.all(
    labels.map((content) => request.post(url, { data: { content } }))
  );
  expect(results.map((r) => r.status())).toEqual([201, 201, 201]);
  const { notes } = await (await request.get(url)).json();
  for (const content of labels)
    expect(notes).toContainEqual(
      expect.objectContaining({ content, mine: true })
    );
});

test("failed publishing leaves text available for retry and notes stay literal", async ({
  page,
}) => {
  await page.goto("/guestbook");
  const input = page.getByRole("textbox", { name: "새 메모" });
  const text = "<b>그대로 보여요</b>";
  await input.fill(text);
  await page.route(
    "**/api/guestbook",
    (r) => r.fulfill({ status: 503, json: {} }),
    { times: 1 }
  );
  await input.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(input).toHaveValue(text);
  await input.press("Enter");
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("device-only mode saves privately and does not publish when sharing is enabled", async ({
  page,
}) => {
  await page.route("**/api/guestbook", (route) =>
    route.fulfill({ json: { mode: "device", notes: [] } })
  );
  await page.goto("/guestbook");
  await expect(page.getByText(/이 브라우저에만/)).toBeVisible();
  const input = page.getByRole("textbox", { name: "새 메모" });
  await input.fill("비공개 메모");
  await input.press("Enter");
  await page.reload();
  await expect(page.getByText("비공개 메모", { exact: true })).toBeVisible();
  await page.unrouteAll();
  await page.reload();
  await expect(page.getByText(/모든 방문자/)).toBeVisible();
  await expect(page.getByText("비공개 메모", { exact: true })).toHaveCount(0);
});

test("retries are idempotent, but separate notes can have identical text", async ({
  request,
}) => {
  await request.get(url);
  const data = {
    content: "두 번 남길 수 있는 인사",
    operation: crypto.randomUUID(),
  };
  for (const operation of [
    data.operation,
    data.operation,
    crypto.randomUUID(),
  ]) {
    expect(
      (await request.post(url, { data: { ...data, operation } })).status()
    ).toBe(201);
  }
  const { notes } = await (await request.get(url)).json();
  expect(notes.filter((note: { mine: boolean }) => note.mine)).toHaveLength(2);
});

test("a public note survives closing its page and is read-only to other browsers", async ({
  page,
  browser,
  baseURL,
}) => {
  const other = await browser.newPage({ baseURL });
  try {
    const content = "공유 메모 " + crypto.randomUUID();
    await page.goto("/guestbook");
    const input = page.getByRole("textbox", { name: "새 메모" });
    await input.fill(content);
    await input.press("Enter");
    const mine = page.getByRole("listitem").filter({ hasText: content });
    await expect(mine.getByRole("button", { name: "메모 삭제" })).toBeVisible();
    await page.goto("/board");
    await page.goto("/guestbook");
    await expect(mine.getByRole("button", { name: "메모 수정" })).toBeVisible();
    await other.goto("/guestbook");
    const card = other.getByRole("listitem").filter({ hasText: content });
    await expect(card).toBeVisible();
    await expect(
      card.getByRole("button", { name: /메모 수정|메모 삭제/ })
    ).toHaveCount(0);
    await mine.getByRole("button", { name: "메모 삭제" }).click();
    await mine.getByRole("button", { name: "삭제 확인" }).click();
    await expect(mine).toHaveCount(0);
    await other.reload();
    await expect(other.getByRole("textbox", { name: "새 메모" })).toBeEnabled();
    await expect(card).toHaveCount(0);
  } finally {
    await other.close();
  }
});
