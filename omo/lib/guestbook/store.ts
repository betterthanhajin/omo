import {
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname } from "node:path";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { applySharedChange } from "./limits";
import {
  emptyBook,
  readBook,
  GuestbookError,
  type Book,
  type Change,
} from "./model";

import {
  file,
  deviceOnly,
  target,
  prefix,
  grantKey,
  localGrant,
  duration,
} from "./location.cjs";
export { deviceOnly };
const key = prefix + "guestbook-v1.json";
// An approval is a short-lived hash of a random value, never the browser cookie.
async function readGrant() {
  if (target === "local") {
    try {
      return JSON.parse(readFileSync(localGrant, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  if (deviceOnly) return null;
  const result = await get(grantKey, { access: "private", useCache: false });
  if (!result) return null;
  if (result.statusCode !== 200) throw new Error("Unable to read approval");
  return new Response(result.stream).json();
}

export async function grantExpiry(code: string): Promise<number> {
  const grant = await readGrant();
  const now = Date.now();
  return grant?.code === code &&
    Number.isSafeInteger(grant.expiresAt) &&
    grant.expiresAt > now &&
    grant.expiresAt <= now + duration
    ? grant.expiresAt
    : 0;
}

// Single Node process only. Never write a serverless instance's temporary disk.
function localBook(owner: string, change?: Change, moderator = false) {
  let book: Book;
  try {
    book = readBook(readFileSync(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    book = emptyBook();
  }
  if (!change) return book;
  const next = applySharedChange(book, change, owner, Date.now(), moderator);
  if (next === book) return book;
  mkdirSync(dirname(file), { recursive: true });
  const temp = file + "." + randomUUID();
  try {
    writeFileSync(temp, JSON.stringify(next), { flag: "wx", mode: 0o600 });
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
  return next;
}

async function snapshot() {
  const data = await get(key, { access: "private", useCache: false });
  if (!data) return { book: emptyBook(), etag: undefined };
  if (data.statusCode !== 200 || !data.blob.etag) throw new GuestbookError(503);
  return {
    book: readBook(await new Response(data.stream).text()),
    etag: data.blob.etag,
  };
}

export async function guestbook(
  owner: string,
  change?: Change,
  approval?: string
): Promise<Book> {
  const moderator = approval !== undefined;
  const checkApproval = async () => {
    if (
      moderator &&
      (change?.method !== "DELETE" || !(await grantExpiry(approval)))
    )
      throw new GuestbookError(403);
  };
  if (deviceOnly) throw new GuestbookError(503);
  if (change?.method === "POST" && !change.operation)
    change = { ...change, operation: randomUUID() };
  if (target === "local") {
    await checkApproval();
    return localBook(owner, change, moderator);
  }
  // A second writer may have changed another note between GET and PUT.
  // Reapply the operation to a fresh snapshot, never blindly overwrite the file.
  for (let attempt = 0; attempt < 4; attempt++) {
    const { book, etag } = await snapshot();
    await checkApproval();
    if (!change) return book;
    const next = applySharedChange(book, change, owner, Date.now(), moderator);
    if (next === book) return book;
    try {
      await put(key, JSON.stringify(next), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: Boolean(etag),
        ifMatch: etag,
      });
      return next;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) continue;
      if (!etag && change.method === "POST") {
        const current = await snapshot();
        if (
          current.book.notes.some(
            (n) => n.owner === owner && n.operation === change.operation
          )
        )
          return current.book;
        if (current.etag) continue;
      }
      throw error;
    }
  }
  throw new GuestbookError(409);
}
