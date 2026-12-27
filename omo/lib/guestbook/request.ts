import type { NextRequest } from "next/server";
import { GuestbookError, parseChange } from "./model";
export const headers = { "Cache-Control": "private, no-store" };

export async function body(request: NextRequest, strict = false) {
  const value = await jsonBody(request, strict, 4096);
  return parseChange(request.method, value);
}
export async function jsonBody(
  request: NextRequest,
  strict: boolean,
  limit: number
): Promise<unknown> {
  const origin = request.headers.get("origin");
  if (strict) {
    const protocol =
      process.env.VERCEL === "1" ? "https:" : request.nextUrl.protocol;
    if (origin !== protocol + "//" + request.headers.get("host"))
      throw new GuestbookError(403);
  }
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
  const bytes = new Uint8Array(limit);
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
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
  } catch {
    throw new GuestbookError(400);
  }
}
