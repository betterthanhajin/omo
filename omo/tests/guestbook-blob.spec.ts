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
  const writes: Headers[] = [];
  const reads: URL[] = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (init?.method === "GET") {
      reads.push(url);
      if (!data) return new Response(null, { status: 404 });
      return new Response(data, { headers: { etag: '"' + version + '"' } });
    }
    const headers = new Headers(init?.headers);
    const next = await new Response(init?.body).text();
    // ETag comparison and replacement must be a single atomic operation.
    writes.push(headers);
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
  } finally {
    globalThis.fetch = originalFetch;
    process.env = env;
  }
});
