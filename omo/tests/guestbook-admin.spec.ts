import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

test.describe.configure({ mode: "serial" });
const api = "/api/guestbook";
const admin = api + "/admin";

function testFile() {
  const file = test.info().config.metadata.guestbookFile as string;
  expect(file).toMatch(/^test-results\/guestbook-\d+\.json$/);
  return file;
}
function grant(code: string) {
  execFileSync(
    process.execPath,
    ["scripts/guestbook-admin.mjs", "local", code],
    {
      env: {
        NODE_ENV: "test",
        PATH: process.env.PATH,
        OMO_GUESTBOOK_FILE: testFile(),
      },
      stdio: "pipe",
    }
  );
}
test("only the approved browser can delete and only the revision it saw", async ({
  request,
  playwright,
  baseURL,
}) => {
  const writer = await playwright.request.newContext({ baseURL });
  const other = await playwright.request.newContext({ baseURL });
  const headers = { Origin: baseURL! };
  try {
    const start = await request.get(admin);
    expect(start.status()).toBe(200);
    expect(start.headers()["cache-control"]).toContain("no-store");
    expect(start.headers()["set-cookie"]).toMatch(/HttpOnly/i);
    const { code } = await start.json();
    expect(code).toMatch(/^[a-f0-9]{32}$/);
    const nextCode = (await (await other.get(admin)).json()).code;
    expect(nextCode).not.toBe(code);
    await writer.get(api);
    const content = "검토용 메모 " + crypto.randomUUID();
    const published = await writer.post(api, { data: { content } });
    const entry = (await published.json()).notes.find(
      (n: { content: string }) => n.content === content
    );
    const data = { id: entry.id, version: entry.version };
    expect(
      (
        await request.delete(admin, {
          headers,
          data: { ...data, code, admin: true },
        })
      ).status()
    ).toBe(403);
    grant(code);
    const status = await (await request.get(admin)).json();
    expect(status.expiresAt).toBeGreaterThan(Date.now());
    expect(status.notes.find((n: { id: number }) => n.id === data.id)).toEqual({
      ...data,
      content,
    });
    expect(
      (await other.delete(admin, { headers, data: { ...data, code } })).status()
    ).toBe(403);
    expect(
      (
        await request.delete(admin, {
          headers: { Origin: "https://elsewhere.invalid" },
          data,
        })
      ).status()
    ).toBe(403);
    expect((await request.delete(admin, { data })).status()).toBe(403);
    expect(
      (
        await request.delete(admin, { headers, data: "incorrect type" })
      ).status()
    ).toBe(415);
    expect((await request.patch(admin, { headers, data })).status()).toBe(405);
    const regular = await request.get(api);
    expect(JSON.stringify(await regular.json())).not.toContain(code);
    expect(
      (
        await request.patch(api, {
          data: { ...data, admin: true, content: "denied" },
        })
      ).status()
    ).toBe(403);
    expect(
      (await request.delete(api, { data: { ...data, admin: true } })).status()
    ).toBe(403);
    expect(
      (
        await writer.patch(api, { data: { ...data, content: content + "!" } })
      ).status()
    ).toBe(200);
    expect((await request.delete(admin, { headers, data })).status()).toBe(409);
    const latest = { ...data, version: 2 };
    grant(nextCode);
    expect(
      (await request.delete(admin, { headers, data: latest })).status()
    ).toBe(403);
    writeFileSync(
      testFile() + ".admin",
      JSON.stringify({ code: nextCode, expiresAt: Date.now() - 1 })
    );
    expect(
      (await other.delete(admin, { headers, data: latest })).status()
    ).toBe(403);
    grant(nextCode);
    grant("revoke");
    expect(
      (await other.delete(admin, { headers, data: latest })).status()
    ).toBe(403);
    grant(nextCode);
    expect(
      (await other.delete(admin, { headers, data: latest })).status()
    ).toBe(200);
    expect((await (await writer.get(api)).json()).notes).not.toContainEqual(
      expect.objectContaining({ id: entry.id })
    );
  } finally {
    await writer.dispose();
    await other.dispose();
  }
});

test("mobile management requires approval, supports cancel, and refreshes after conflicts", async ({
  request,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const content = "모바일 확인 " + crypto.randomUUID();
  await request.get(api);
  const res = await request.post(api, { data: { content } });
  const note = (await res.json()).notes.find(
    (n: { content: string }) => n.content === content
  );
  await page.goto("/guestbook?admin=1");
  const identifier = page.getByLabel("브라우저 확인 코드");
  await expect(identifier).toBeVisible();
  const code = await identifier.inputValue();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(btn("관리자 삭제")).toHaveCount(0);
  await btn("승인 확인").click();
  await expect(page.getByRole("status")).toContainText("승인 대기");
  grant(code);
  await btn("승인 확인").click();
  const item = page.getByRole("listitem").filter({ hasText: content });
  await expect(item).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true);
  const remove = item.getByRole("button", { name: "관리자 삭제", exact: true });
  await remove.click();
  await btn("취소").click();
  await remove.click();
  await request.patch(api, { data: { ...note, content: content + "!" } });
  await btn("삭제 확인").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "바뀌었거나"
  );
  await btn("새로고침").click();
  await expect(item).toContainText(content + "!");
  await remove.click();
  await btn("삭제 확인").click();
  await expect(item).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("관리 중", { exact: false })).toBeVisible();
  grant("revoke");
  await btn("새로고침").click();
  await expect(identifier).toBeVisible();
  await expect(btn("관리자 삭제")).toHaveCount(0);
});

test("terminal refuses invalid codes and environment mismatches", () => {
  const file = testFile();
  const env = {
    PATH: process.env.PATH,
    NODE_ENV: "test" as const,
    OMO_GUESTBOOK_FILE: file,
  };
  for (const args of [
    ["preview", "a".repeat(32)],
    ["local", "bogus"],
    ["production", "revoke"],
  ]) {
    expect(() =>
      execFileSync(process.execPath, ["scripts/guestbook-admin.mjs", ...args], {
        env,
        stdio: "pipe",
      })
    ).toThrow();
  }
});
