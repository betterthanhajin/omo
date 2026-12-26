import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  GuestbookError,
  parseChange,
  visibleNotes,
} from "@/lib/guestbook/model";
import { guestbook, deviceOnly } from "@/lib/guestbook/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const cookieName = "omo-guest";
const headers = { "Cache-Control": "private, no-store" };

async function body(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site")
    throw new GuestbookError(403);
  if (
    origin &&
    !["https://", "http://"].some(
      (protocol) => origin === protocol + request.headers.get("host")
    )
  )
    throw new GuestbookError(403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    throw new GuestbookError(415);
  const stream = request.body?.getReader();
  if (!stream) throw new GuestbookError(400);
  const bytes = new Uint8Array(4096);
  let offset = 0;
  while (true) {
    const { done, value } = await stream.read();
    if (done) break;
    if (offset + value.length > bytes.length) {
      await stream.cancel();
      throw new GuestbookError(413);
    }
    bytes.set(value, offset);
    offset += value.length;
  }
  try {
    return parseChange(
      request.method,
      JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)))
    );
  } catch {
    throw new GuestbookError(400);
  }
}

async function handle(request: NextRequest) {
  try {
    const read = request.method === "GET";
    if (deviceOnly && read)
      return NextResponse.json({ mode: "device", notes: [] }, { headers });
    const session = request.cookies.get(cookieName)?.value;
    if (!session && !read) throw new GuestbookError(403);
    const credential = session || randomUUID();
    const owner = createHash("sha256").update(credential).digest("hex");
    const book = await guestbook(owner, read ? undefined : await body(request));
    const response = NextResponse.json(
      { mode: "shared", notes: visibleNotes(book, owner) },
      { headers, status: request.method === "POST" ? 201 : 200 }
    );
    if (!session)
      response.cookies.set(cookieName, credential, {
        httpOnly: true,
        secure:
          process.env.VERCEL === "1" || request.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: "/api/guestbook",
        maxAge: 365 * 86400,
      });
    return response;
  } catch (error) {
    const status = error instanceof GuestbookError ? error.status : 503;
    return NextResponse.json({ error: status }, { headers, status });
  }
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
