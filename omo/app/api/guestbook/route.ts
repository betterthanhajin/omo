import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { GuestbookError, visibleNotes } from "@/lib/guestbook/model";
import { guestbook, deviceOnly } from "@/lib/guestbook/store";

import { headers, body } from "@/lib/guestbook/request";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const cookieName = "omo-guest";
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
    return NextResponse.json(
      { error: status },
      {
        headers: status === 429 ? { ...headers, "Retry-After": "60" } : headers,
        status,
      }
    );
  }
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
