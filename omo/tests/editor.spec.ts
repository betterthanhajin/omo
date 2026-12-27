import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
const api = "/api/editor";

function grant(code: string, script = "editor-admin") {
  const file = test.info().config.metadata.guestbookFile as string;
  expect(file).toMatch(/^test-results\/guestbook-\d+\.json$/);
  execFileSync(
    process.execPath,
    ["scripts/" + script + ".mjs", "local", code],
    {
      env: {
        NODE_ENV: "test",
        PATH: process.env.PATH,
        OMO_EDITOR_FILE: file + ".articles",
      },
      stdio: "pipe",
    }
  );
}

test.describe.configure({ mode: "serial" });
test("editor access is separate, writes require approval, origin, explicit version and valid input", async ({
  request,
  baseURL,
  playwright,
}) => {
  const other = await playwright.request.newContext({ baseURL });
  const headers = { Origin: baseURL! };
  const entry = {
    index: "editor-test-" + crypto.randomUUID(),
    title: "임시 검증 글",
    body: "여기에 본문을 적어요",
    tags: ["테스트"],
  };
  const data = { action: "publish", entry, version: null };
  const start = await request.get(api);
  expect(start.status()).toBe(200);
  expect(start.headers()["cache-control"]).toContain("no-store");
  expect(start.headers()["set-cookie"]).toMatch(/HttpOnly/);
  const { code, posts } = await start.json();
  expect(code).toMatch(/^[a-f0-9]{32}$/);
  expect(posts).toBeUndefined();
  await other.get(api);
  try {
    expect((await request.post(api, { headers, data })).status()).toBe(403);
    grant(code);
    expect(
      (await (await request.get(api)).json()).posts.length
    ).toBeGreaterThanOrEqual(6);
    expect(
      (await other.post(api, { headers, data: { ...data, code } })).status()
    ).toBe(403);
    expect((await request.post(api, { data })).status()).toBe(403);
    expect(
      (
        await request.post(api, {
          headers: { Origin: "https://elsewhere.invalid" },
          data,
        })
      ).status()
    ).toBe(403);
    for (const invalid of [
      { index: "../oops" },
      { title: "   " },
      { tags: ["#bad"] },
      { body: "" },
      { date: "2025-02-30" },
    ]) {
      expect(
        (
          await request.post(api, {
            headers,
            data: { ...data, entry: { ...entry, ...invalid } },
          })
        ).status()
      ).toBe(400);
    }
    expect(
      (
        await request.post(api, {
          headers,
          data: { ...data, entry: { ...entry, index: "1" } },
        })
      ).status()
    ).toBe(409);
    expect(
      (
        await request.post(api, {
          headers,
          data: { ...data, version: undefined },
        })
      ).status()
    ).toBe(400);
    grant("revoke");
    expect((await request.post(api, { headers, data })).status()).toBe(403);
  } finally {
    grant("revoke");
    await other.dispose();
  }
});

test("mobile drafts stay local, preview is inert, reload reopens and delete needs confirmation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const token = "비공개 초안 " + crypto.randomUUID();
  const sent: string[] = [];
  page.on("request", (r) => {
    if (
      r.postData()?.includes(token) ||
      r.url().includes("editor-pixel.invalid")
    )
      sent.push(r.url());
  });
  await page.goto("/write");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("새 글 쓰기").click();
  await page.getByLabel("제목", { exact: true }).fill(token);
  await page.getByLabel("태그", { exact: true }).fill("React, Hooks");
  await page
    .getByLabel("본문", { exact: true })
    .fill(
      "## 예시\n\n**강조** <script>alert(1)</script> ![](https://editor-pixel.invalid/a)"
    );
  await button("미리보기").click();
  await expect(page.locator("article strong")).toHaveText("강조");
  await expect(page.locator("article script, article img")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true);
  await page.reload();
  await page.getByRole("button", { name: token }).click();
  await expect(page.getByLabel("본문", { exact: true })).toHaveValue(/강조/);
  await button("발행하기").click();
  await expect(page.getByLabel("글 관리 확인 코드")).toBeVisible();
  await button("닫기").click();
  expect(sent).toEqual([]);
  await button("글 관리로").click();
  await button("임시 글 삭제").click();
  await button("취소").click();
  await expect(page.getByRole("button", { name: token })).toBeVisible();
  await button("임시 글 삭제").click();
  await button("삭제 확인").click();
  await expect(page.getByRole("button", { name: token })).toHaveCount(0);
});

test("malformed storage does not hide readable drafts or erase the broken record", async ({
  page,
}) => {
  await page.goto("/write");
  await page.evaluate(() => {
    localStorage.setItem("omo.draft.v1.broken", "{");
    localStorage.setItem(
      "omo.draft.v1.valid",
      JSON.stringify({
        id: "valid",
        index: "",
        title: "복구할 초안",
        body: "본문",
        tags: [],
        version: null,
        updated: 1,
      })
    );
  });
  await page.reload();
  await expect(page.getByRole("button", { name: /복구할 초안/ })).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("omo.draft.v1.broken"))
  ).toBe("{");
});

test("a stale revision is kept separately when opening the current published version", async ({
  page,
}) => {
  await page.goto("/write");
  await page.evaluate(() =>
    localStorage.setItem(
      "omo.draft.v1.stale",
      JSON.stringify({
        id: "stale",
        index: "1",
        title: "이전 초안",
        body: "임시 본문",
        tags: [],
        version: "old",
        updated: 1,
      })
    )
  );
  const { code } = await (await page.request.get(api)).json();
  grant(code);
  try {
    await page.reload();
    await page.getByRole("button", { name: /발행 글 \d/ }).click();
    await page.getByRole("button", { name: /^반갑습니다/ }).click();
    await expect(page.getByLabel("제목", { exact: true })).toHaveValue(
      "반갑습니다"
    );
    await page.getByRole("button", { name: "글 관리로" }).click();
    await expect(page.getByRole("button", { name: /이전 초안/ })).toBeVisible();
  } finally {
    grant("revoke");
  }
});
