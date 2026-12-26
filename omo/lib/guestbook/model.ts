export const MAX_LENGTH = 300;

type Entry = {
  operation?: string;
  id: number;
  content: string;
  owner: string;
  created: number;
  version: number;
};
export type WriteRecord = {
  at: number;
  owner: string;
  method: "POST" | "PATCH";
  operation?: string;
  digest?: string;
};
export type Book = { nextId: number; notes: Entry[]; recent?: WriteRecord[] };
export type Note = Pick<Entry, "id" | "version" | "content"> & {
  mine: boolean;
};
export type View = { mode: "device" | "shared"; notes: Note[] };
export type Change =
  | { method: "POST"; content: string; operation?: string }
  | { method: "PATCH"; id: number; version: number; content: string }
  | { method: "DELETE"; id: number; version: number };

export class GuestbookError extends Error {
  constructor(readonly status: number) {
    super("Guestbook request failed");
  }
}

export function emptyBook(): Book {
  return { nextId: 1, notes: [] };
}
export function readBook(json: string): Book {
  const book: Book = JSON.parse(json);
  if (
    !Number.isSafeInteger(book?.nextId) ||
    book.nextId < 1 ||
    !Array.isArray(book.notes) ||
    (book.recent !== undefined &&
      (!Array.isArray(book.recent) ||
        !book.recent.every(
          (r) =>
            Number.isFinite(r.at) &&
            typeof r.owner === "string" &&
            (r.method === "POST" || r.method === "PATCH")
        ))) ||
    !book.notes.every(
      (n) =>
        Number.isSafeInteger(n.id) &&
        n.id < book.nextId &&
        typeof n.content === "string" &&
        typeof n.owner === "string" &&
        Number.isSafeInteger(n.version) &&
        Number.isFinite(n.created)
    )
  )
    throw new Error("Invalid guestbook");
  return book;
}

// Explicit projection keeps author credentials and internal metadata off the wire.
export function visibleNotes(book: Book, owner: string): Note[] {
  return book.notes.map(({ id, content, version, owner: author }) => ({
    id,
    content,
    version,
    mine: author === owner,
  }));
}

export function parseChange(method: string, value: unknown): Change {
  if (!value || typeof value !== "object") throw new GuestbookError(400);
  const { content, id, version } = value as Partial<Entry>;
  const text = typeof content === "string" ? content.trim() : "";
  if (method !== "DELETE" && (!text || text.length > MAX_LENGTH))
    throw new GuestbookError(400);
  if (method === "POST") {
    const operation = "operation" in value ? value.operation : undefined;
    if (
      operation !== undefined &&
      (typeof operation !== "string" || !/^[a-f0-9-]{36}$/.test(operation))
    )
      throw new GuestbookError(400);
    return { method, content: text, operation };
  }
  if (
    !id ||
    !version ||
    !Number.isSafeInteger(id) ||
    !Number.isSafeInteger(version)
  )
    throw new GuestbookError(400);
  if (method === "DELETE") return { method, id, version };
  if (method === "PATCH") return { method, id, version, content: text };
  throw new GuestbookError(405);
}

export function applyChange(
  book: Book,
  change: Change,
  owner: string,
  moderator = false
): Book {
  if (change.method === "POST") {
    if (change.operation) {
      const previous = book.notes.find(
        (note) => note.owner === owner && note.operation === change.operation
      );
      if (previous) {
        if (previous.content !== change.content) throw new GuestbookError(409);
        return book;
      }
    }
    if (book.notes.length >= 500) throw new GuestbookError(507);
    const now = Date.now();
    if (
      book.notes.filter((n) => n.owner === owner && now - n.created < 60_000)
        .length >= 5
    )
      throw new GuestbookError(429);
    const entry = {
      operation: change.operation,
      id: book.nextId,
      content: change.content,
      version: 1,
      owner,
      created: now,
    };
    return { nextId: entry.id + 1, notes: [entry, ...book.notes] };
  }
  const note = book.notes.find((n) => n.id === change.id);
  if (!note) throw new GuestbookError(404);
  if (note.owner !== owner && !(moderator && change.method === "DELETE"))
    throw new GuestbookError(403);
  if (note.version !== change.version) throw new GuestbookError(409);
  const notes =
    change.method === "DELETE"
      ? book.notes.filter((n) => n !== note)
      : book.notes.map((n) =>
          n === note
            ? { ...n, content: change.content, version: n.version + 1 }
            : n
        );
  return { ...book, notes };
}
