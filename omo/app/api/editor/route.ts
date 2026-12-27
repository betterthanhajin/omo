import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { grantExpiry } from "@/lib/browser-grant";
import { GuestbookError } from "@/lib/guestbook/model";
import { headers, jsonBody } from "@/lib/guestbook/request";
import { deviceOnly, target } from "@/lib/storage-location.cjs";
import { managedCatalog, savePublication } from "@/lib/editor/store";
import { EditorError } from "@/lib/editor/catalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
async function handle(request: NextRequest) {
  try {
    if (deviceOnly) throw new EditorError(503);
    const secure = target !== "local" || request.nextUrl.protocol === "https:";
    const name = secure ? "__Host-omo-editor" : "omo-editor-local";
    const cookie = request.cookies.get(name)?.value;
    const session = cookie || randomUUID();
    const code = createHash("sha256")
      .update("editor:" + session)
      .digest("hex")
      .slice(0, 32);
    const expiresAt = cookie ? await grantExpiry(code, "editor") : 0;
    const writing = request.method === "POST";
    if (!expiresAt) {
      if (writing) throw new EditorError(403);
      const response = NextResponse.json(
        { target, code, expiresAt: 0 },
        { headers }
      );
      if (!cookie)
        response.cookies.set(name, session, {
          httpOnly: true,
          sameSite: "strict",
          path: "/",
          secure,
        });
      return response;
    }
    const posts = writing
      ? await savePublication(code, await jsonBody(request, true, 384000))
      : await managedCatalog();
    return NextResponse.json({ target, expiresAt, posts }, { headers });
  } catch (error) {
    const status =
      error instanceof EditorError || error instanceof GuestbookError
        ? error.status
        : 503;
    return NextResponse.json({ error: status }, { headers, status });
  }
}
export { handle as GET, handle as POST };
