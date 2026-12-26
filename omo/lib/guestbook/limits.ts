import { createHash } from "node:crypto";
import {
  applyChange,
  GuestbookError,
  type Book,
  type Change,
  type WriteRecord,
} from "./model";

const WINDOW = 60_000;
const invisible = new RegExp(
  String.raw`[\s\p{Default_Ignorable_Code_Point}]`,
  "gu"
);

function signature(content: string) {
  const normalized = content
    .normalize("NFKC")
    .toLowerCase()
    .replace(invisible, "");
  const links = normalized.match(/https?:\/\/(?:www\.)?|www\./g)?.length ?? 0;
  // Keep short greetings repeatable even on busy days.
  const digest =
    links || normalized.length >= 12
      ? createHash("sha256").update(normalized).digest("hex")
      : undefined;
  return { digest, invalid: !normalized || links > 2 };
}

// Seed from pre-upgrade notes on the first mutation, including a deletion.
function history(book: Book, now: number): WriteRecord[] {
  const current = (at: number) => now - at < WINDOW;
  if (book.recent) return book.recent.filter((r) => current(r.at));
  return book.notes
    .filter((n) => current(n.created))
    .map((n) => ({
      at: n.created,
      owner: n.owner,
      method: "POST",
      operation: n.operation,
      digest: signature(n.content).digest,
    }));
}

// Always run on the latest snapshot, including each conditional-write retry.
export function applySharedChange(
  book: Book,
  change: Change,
  owner: string,
  now = Date.now(),
  moderator = false
): Book {
  const next = applyChange(book, change, owner, moderator);
  if (next === book) return book;
  const recent = history(book, now);
  if (change.method === "DELETE") return { ...next, recent };
  const operation = change.method === "POST" ? change.operation : undefined;
  if (
    operation &&
    recent.some((r) => r.owner === owner && r.operation === operation)
  )
    throw new GuestbookError(409);
  const { digest, invalid } = signature(change.content);
  if (invalid) throw new GuestbookError(422);
  const count = recent.filter(
    (r) => r.owner === owner && r.method === change.method
  ).length;
  if (
    recent.length >= 90 ||
    count >= (change.method === "POST" ? 5 : 10) ||
    (digest && recent.filter((r) => r.digest === digest).length >= 2)
  )
    throw new GuestbookError(429);
  recent.push({ at: now, owner, method: change.method, digest, operation });
  return { ...next, recent };
}
