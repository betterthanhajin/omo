import { test, expect } from "@playwright/test";

test("private publishing retains concurrent posts, rechecks editor rights and never resurrects an archive", async () => {
  const env = process.env,
    fetch = globalThis.fetch;
  process.env = {
    ...env,
    VERCEL: "1",
    VERCEL_ENV: "preview",
    BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_fixture_fake",
    BLOB_STORE_ID: "",
    VERCEL_OIDC_TOKEN: "",
  };
  let data: string | undefined,
    revision = 0,
    approved = true,
    revoke = false,
    unavailable = false;
  const code = "f".repeat(32);
  const articleKey = "/omo/preview/articles-v1.json";
  const grantKey = "/omo/preview/editor-v1.json";
  const paths: string[] = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (init?.method === "GET") {
      paths.push(url.pathname);
      if (url.searchParams.get("cache") !== "0") throw Error("cached read");
      if (url.pathname === grantKey)
        return Response.json(
          approved ? { code, expiresAt: Date.now() + 60000 } : null
        );
      if (url.pathname !== articleKey || unavailable)
        return new Response(null, { status: 403 });
      if (!data) return new Response(null, { status: 404 });
      return new Response(data, { headers: { etag: '"' + revision + '"' } });
    }
    const next = await new Response(init?.body).text();
    const h = new Headers(init?.headers);
    if (revoke) {
      approved = false;
      revoke = false;
      revision++;
    }
    if (
      (revision && h.get("x-if-match") !== '"' + revision + '"') ||
      (!revision && h.get("x-allow-overwrite") !== "0")
    ) {
      return Response.json(
        { error: { code: "precondition_failed" } },
        { status: 412 }
      );
    }
    data = next;
    revision++;
    return Response.json({
      url: "https://fixture.invalid/file",
      pathname: "test",
      etag: '"' + revision + '"',
    });
  };
  try {
    const { savePublication, readerCatalog, managedCatalog } = await import(
      "../lib/editor/store"
    );
    const create = (index: string) => ({
      action: "publish",
      version: null,
      entry: { index, body: "공개 본문", title: index, tags: ["테스트"] },
    });
    await Promise.all(
      ["one", "two"].map((index) => savePublication(code, create(index)))
    );
    const posts = await managedCatalog();
    expect(posts.map((p) => p.index)).toEqual(
      expect.arrayContaining(["one", "two"])
    );
    const record = posts.find((p) => p.index === "one")!;
    const changes = await Promise.allSettled(
      ["A", "B"].map((title) =>
        savePublication(code, {
          action: "publish",
          version: record.version,
          entry: { ...record, title },
        })
      )
    );
    expect(changes.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(changes.find((x) => x.status === "rejected")).toMatchObject({
      reason: { status: 409 },
    });
    const bundled = posts.find((p) => p.index === "1")!;
    await savePublication(code, {
      action: "archive",
      index: "1",
      version: bundled.version,
    });
    expect((await readerCatalog("1")).some((p) => p.index === "1")).toBe(false);
    unavailable = true;
    await expect(readerCatalog("1")).rejects.toThrow();
    unavailable = false;
    revoke = true;
    await expect(savePublication(code, create("third"))).rejects.toMatchObject({
      status: 403,
    });
    expect((await readerCatalog()).some((p) => p.index === "third")).toBe(
      false
    );
    expect(new Set(paths)).toEqual(new Set([articleKey, grantKey]));
  } finally {
    globalThis.fetch = fetch;
    process.env = env;
  }
});
