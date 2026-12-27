import { readFileSync } from "node:fs";
import { get } from "@vercel/blob";
import {
  deviceOnly,
  target,
  grantKey,
  localGrant,
  duration,
  editorGrant,
  editorGrantKey,
} from "./storage-location.cjs";
// An approval is a short-lived hash of a random value, never the browser cookie.
async function readGrant(editor: boolean) {
  if (target === "local") {
    try {
      return JSON.parse(
        readFileSync(editor ? editorGrant : localGrant, "utf8")
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  if (deviceOnly) return null;
  const result = await get(editor ? editorGrantKey : grantKey, {
    access: "private",
    useCache: false,
  });
  if (!result) return null;
  if (result.statusCode !== 200) throw new Error("Unable to read approval");
  return new Response(result.stream).json();
}

export async function grantExpiry(
  code: string,
  role: "guestbook" | "editor" = "guestbook"
): Promise<number> {
  const grant = await readGrant(role === "editor");
  const now = Date.now();
  return grant?.code === code &&
    Number.isSafeInteger(grant.expiresAt) &&
    grant.expiresAt > now &&
    grant.expiresAt <= now + duration
    ? grant.expiresAt
    : 0;
}
