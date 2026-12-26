import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { GuestbookError } from "@/lib/guestbook/model";
import { guestbook, deviceOnly, grantExpiry } from "@/lib/guestbook/store";
import { body, headers } from "@/lib/guestbook/request";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function handle(request: NextRequest) {
  try {
    if (deviceOnly) throw new GuestbookError(404);
    const secure =
      process.env.VERCEL === "1" || request.nextUrl.protocol === "https:";
    const name = secure ? "__Host-omo-moderator" : "omo-moderator-local";
    const cookie = request.cookies.get(name)?.value;
    const session = cookie || randomUUID();
    const code = createHash("sha256")
      .update(session)
      .digest("hex")
      .slice(0, 32);
    const deleting = request.method === "DELETE";
    const change = deleting ? await body(request, true) : undefined;
    const expiresAt = cookie ? await grantExpiry(code) : 0;
    if (!expiresAt) {
      if (deleting) throw new GuestbookError(403);
      const result = NextResponse.json({ code, expiresAt: 0 }, { headers });
      if (!cookie)
        result.cookies.set(name, session, {
          path: "/",
          httpOnly: true,
          sameSite: "strict",
          secure,
        });
      return result;
    }
    // A delete rechecks the private grant on every conditional-write retry.
    const book = await guestbook("", change, deleting ? code : undefined);
    const notes = book.notes.map(({ id, version, content }) => ({
      id,
      version,
      content,
    }));
    return NextResponse.json({ expiresAt, notes }, { headers });
  } catch (error) {
    const status = error instanceof GuestbookError ? error.status : 503;
    return NextResponse.json({ error: status }, { headers, status });
  }
}
export { handle as GET, handle as DELETE };
