import { test, expect } from "@playwright/test";

test("private Blob retries conditional writes without losing concurrent notes", async () => {
  const originalFetch = globalThis.fetch;
  const env = process.env;
  // The SDK runs against a local in-memory fetch stub. No Vercel access required.
  process.env = {
    ...env,
    VERCEL: "1",
    VERCEL_ENV: "preview",
    BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_fixture_fake",
    BLOB_STORE_ID: "",
    VERCEL_OIDC_TOKEN: "",
  };
  let data: string | undefined;
  let version = 0;
  const code = "a".repeat(32);
  let approved = true;
  let revokeOnConflict = false;
  const writes: Headers[] = [];
  const reads: URL[] = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (init?.method === "GET") {
      reads.push(url);
      if (url.pathname.endsWith("moderator-v1.json")) {
        return Response.json(
          approved ? { code, expiresAt: Date.now() + 60000 } : null
        );
      }
      if (!data) return new Response(null, { status: 404 });
      return new Response(data, { headers: { etag: '"' + version + '"' } });
    }
    const headers = new Headers(init?.headers);
    const next = await new Response(init?.body).text();
    // ETag comparison and replacement must be a single atomic operation.
    writes.push(headers);
    if (revokeOnConflict) {
      revokeOnConflict = false;
      approved = false;
      version++;
    }
    if (version && headers.get("x-if-match") !== '"' + version + '"') {
      return Response.json(
        { error: { code: "precondition_failed" } },
        { status: 412 }
      );
    }
    data = next;
    version++;
    return Response.json({
      url: "https://fixture.invalid/file",
      pathname: "test",
      etag: '"' + version + '"',
    });
  };
  try {
    const { guestbook } = await import("../lib/guestbook/store");
    const author = "test";
    const post = { method: "POST", content: "동일한 내용" } as const;
    await guestbook(author, post);
    await Promise.all([guestbook(author, post), guestbook(author, post)]);
    const latest = await guestbook(author);
    expect(latest.notes.map((n) => n.id)).toEqual([3, 2, 1]);
    expect(
      reads.every(
        (u) =>
          u.pathname.startsWith("/omo/preview/") &&
          u.searchParams.get("cache") === "0"
      )
    ).toBe(true);
    expect(writes[0].get("x-allow-overwrite")).toBe("0");
    expect(writes.slice(1).every((h) => h.has("x-if-match"))).toBe(true);
    expect(writes.length).toBeGreaterThan(3);
    await guestbook(author, post);
    const raced = await Promise.allSettled([
      guestbook(author, post),
      guestbook(author, post),
    ]);
    expect(raced.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(raced.find((r) => r.status === "rejected")).toMatchObject({
      reason: { status: 429 },
    });
    expect((await guestbook(author)).notes).toHaveLength(5);
    revokeOnConflict = true;
    await expect(
      guestbook("", { method: "DELETE", id: 1, version: 1 }, code)
    ).rejects.toMatchObject({ status: 403 });
    expect((await guestbook(author)).notes).toHaveLength(5);
    expect(
      reads.filter(
        (url) =>
          url.pathname === "/omo/preview/moderator-v1.json" &&
          url.searchParams.get("cache") === "0"
      )
    ).toHaveLength(2);
  } finally {
    globalThis.fetch = originalFetch;
    process.env = env;
  }
});
