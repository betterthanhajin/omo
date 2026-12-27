import { test, expect } from "@playwright/test";

const url = "/api/guestbook";

test("removing notes doesn't reset the writer's limit, retries only count once", async ({
  request,
}) => {
  await request.get(url);
  for (let i = 0; i < 5; i++) {
    const data = { operation: crypto.randomUUID(), content: "작성 제한 " + i };
    const response = await request.post(url, { data });
    expect(response.status()).toBe(201);
    expect((await request.post(url, { data })).status()).toBe(201);
    const note = (await response.json()).notes.find(
      (n: { mine: boolean }) => n.mine
    );
    expect((await request.delete(url, { data: note })).ok()).toBeTruthy();
  }
  const last = await request.post(url, { data: { content: "여섯 번째" } });
  expect(last.status()).toBe(429);
  expect(last.headers()["retry-after"]).toBe("60");
});

test("link stuffing and invisible text are blocked on creation and edit", async ({
  request,
}) => {
  await request.get(url);
  const invalid = "https://a.invalid http://b.invalid ｗｗｗ.c.invalid";
  for (const content of [invalid, "\u200B\u2060"]) {
    expect((await request.post(url, { data: { content } })).status()).toBe(422);
  }
  const res = await request.post(url, {
    data: { content: "참고해 주세요. https://example.com" },
  });
  const note = (await res.json()).notes.find((n: { mine: boolean }) => n.mine);
  expect(
    (await request.patch(url, { data: { ...note, content: invalid } })).status()
  ).toBe(422);
  expect((await request.delete(url, { data: note })).status()).toBe(200);
});

test("changing browser or spacing doesn't reset repeated advertisements", async ({
  playwright,
  baseURL,
}) => {
  const domain = crypto.randomUUID() + ".invalid";
  for (const [i, text] of Array.from(
    ["HTTPS://", "h t t p s://", "https:\u200B//"].entries()
  )) {
    const actor = await playwright.request.newContext({ baseURL });
    try {
      await actor.get(url);
      const result = await actor.post(url, {
        data: { content: text + domain },
      });
      expect(result.status()).toBe(i < 2 ? 201 : 429);
      if (result.ok()) {
        const note = (await result.json()).notes.find(
          (n: { mine: boolean }) => n.mine
        );
        await actor.delete(url, { data: note });
      }
    } finally {
      await actor.dispose();
    }
  }
});

test("edit quota expires and an old operation cannot restore a removed post", async () => {
  const { applySharedChange } = await import("../lib/guestbook/limits");
  const { emptyBook } = await import("../lib/guestbook/model");
  const start = Date.now();
  const post = {
    method: "POST",
    content: "안녕하세요",
    operation: crypto.randomUUID(),
  } as const;
  let book = applySharedChange(emptyBook(), post, "one", start);
  const patch = { method: "PATCH", id: 1, content: "수정" } as const;
  for (let version = 1; version <= 10; version++) {
    book = applySharedChange(book, { ...patch, version }, "one", start);
  }
  expect(() =>
    applySharedChange(book, { ...patch, version: 11 }, "one", start + 59999)
  ).toThrow(expect.objectContaining({ status: 429 }));
  const expired = applySharedChange(
    book,
    { ...patch, version: 11 },
    "one",
    start + 60000
  );
  expect(expired.notes[0].version).toBe(12);
  const removed = applySharedChange(
    book,
    { method: "DELETE", id: 1, version: 11 },
    "one",
    start
  );
  expect(() => applySharedChange(removed, post, "one", start + 1)).toThrow(
    expect.objectContaining({ status: 409 })
  );
});

test("legacy records still count when deleted, and busy guestbooks permit cleanup", async () => {
  const { applySharedChange } = await import("../lib/guestbook/limits");
  const { applyChange, emptyBook } = await import("../lib/guestbook/model");
  const add = { method: "POST", content: "안녕하세요" } as const;
  let book = emptyBook();
  for (let n = 0; n < 5; n++) book = applyChange(book, add, "first");
  const now = Date.now();
  book = applySharedChange(
    book,
    { method: "DELETE", id: 1, version: 1 },
    "first",
    now
  );
  expect(() => applySharedChange(book, add, "first", now)).toThrow(
    expect.objectContaining({ status: 429 })
  );
  for (let n = 5; n < 90; n++)
    book = applySharedChange(book, add, String(n), now);
  expect(() => applySharedChange(book, add, "another", now)).toThrow(
    expect.objectContaining({ status: 429 })
  );
  expect(
    applySharedChange(
      book,
      { method: "DELETE", id: 2, version: 1 },
      "first",
      now
    ).notes
  ).toHaveLength(88);
});
