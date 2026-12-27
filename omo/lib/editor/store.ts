import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import {
  articleFile,
  deviceOnly,
  prefix,
  target,
} from "../storage-location.cjs";
import { grantExpiry } from "../browser-grant";
import { publishedPosts, readPost } from "../posts";
import {
  applyPublication,
  baseRecords,
  EditorError,
  merge,
  publicPosts,
} from "./catalog";
import type { RecordEntry } from "./fields";

const key = prefix + "articles-v1.json";
function parse(source: string): RecordEntry[] {
  const data = JSON.parse(source);
  if (
    !Array.isArray(data) ||
    !data.every(
      (p) =>
        typeof p.index === "string" &&
        typeof p.archived === "boolean" &&
        typeof p.title === "string" &&
        typeof p.body === "string" &&
        Array.isArray(p.tags) &&
        typeof p.version === "string"
    )
  )
    throw new Error("Invalid publication catalog");
  return data;
}
function local() {
  try {
    return parse(readFileSync(articleFile, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
function saveLocal(data: string) {
  mkdirSync(dirname(articleFile), { recursive: true });
  const tmp = articleFile + "." + randomUUID();
  try {
    writeFileSync(tmp, data, { flag: "wx", mode: 0o600 });
    renameSync(tmp, articleFile);
  } finally {
    rmSync(tmp, { force: true });
  }
}
async function snapshot() {
  const result = await get(key, { access: "private", useCache: false });
  if (!result) return { items: [] as RecordEntry[], etag: undefined };
  if (result.statusCode !== 200 || !result.blob.etag)
    throw new EditorError(503);
  return {
    items: parse(await new Response(result.stream).text()),
    etag: result.blob.etag,
  };
}

async function overrides() {
  if (target === "local") return local();
  if (deviceOnly) throw new EditorError(503);
  return (await snapshot()).items;
}
export async function readerCatalog(selected?: string) {
  let files;
  try {
    files = publishedPosts();
  } catch (error) {
    if (selected === undefined) throw error;
    const single = readPost(selected);
    files = single ? [single] : [];
  }
  // Never bypass an archive by falling back to bundled files on a store error.
  const updates = await overrides();
  return updates.length ? publicPosts(baseRecords(files), updates) : files;
}
export async function managedCatalog() {
  return merge(baseRecords(publishedPosts()), await overrides());
}

export async function savePublication(code: string, change: unknown) {
  if (deviceOnly) throw new EditorError(503);
  const base = baseRecords(publishedPosts());
  for (let i = 0; i < 4; i++) {
    const remote = target === "local" ? null : await snapshot();
    if (!(await grantExpiry(code, "editor"))) throw new EditorError(403);
    // A single local process reads and replaces the file without yielding.
    const updates = applyPublication(base, remote?.items ?? local(), change);
    const data = JSON.stringify(updates);
    if (Buffer.byteLength(data) > 2_000_000) throw new EditorError(507);
    if (!remote) saveLocal(data);
    else {
      const { etag } = remote;
      try {
        await put(key, data, {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          allowOverwrite: Boolean(etag),
          ifMatch: etag,
        });
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) continue;
        if (!etag && (await snapshot()).etag) continue;
        throw error;
      }
    }
    return merge(base, updates);
  }
  throw new EditorError(409);
}
