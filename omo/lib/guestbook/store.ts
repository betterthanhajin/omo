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
import {
  applyChange,
  emptyBook,
  readBook,
  GuestbookError,
  type Book,
  type Change,
} from "./model";

const file = process.env.OMO_GUESTBOOK_FILE || ".data/guestbook.json";
const hosted = process.env.VERCEL === "1";
const remote =
  hosted &&
  Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export const deviceOnly = hosted && !remote;
const key =
  process.env.VERCEL_ENV === "production"
    ? "omo/production/guestbook-v1.json"
    : "omo/preview/guestbook-v1.json";

// Single Node process only. Never write a serverless instance's temporary disk.
function localBook(owner: string, change?: Change) {
  let book: Book;
  try {
    book = readBook(readFileSync(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    book = emptyBook();
  }
  if (!change) return book;
  const next = applyChange(book, change, owner);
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

export async function guestbook(owner: string, change?: Change): Promise<Book> {
  if (deviceOnly) throw new GuestbookError(503);
  if (change?.method === "POST" && !change.operation)
    change = { ...change, operation: randomUUID() };
  if (!remote) return localBook(owner, change);
  // A second writer may have changed another note between GET and PUT.
  // Reapply the operation to a fresh snapshot, never blindly overwrite the file.
  for (let attempt = 0; attempt < 4; attempt++) {
    const { book, etag } = await snapshot();
    if (!change) return book;
    const next = applyChange(book, change, owner);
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
