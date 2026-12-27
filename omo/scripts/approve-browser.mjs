import { put } from "@vercel/blob";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";

import {
  target,
  deviceOnly,
  localGrant,
  grantKey,
  editorGrant,
  editorGrantKey,
  duration,
} from "../lib/storage-location.cjs";

export async function approveBrowser(editor = false) {
  const [environment, code, ...extra] = process.argv.slice(2);
  if (!code || extra.length || !/^(?:[a-f0-9]{32}|revoke)$/.test(code)) {
    console.error(
      "npm run " +
        (editor ? "editor" : "guestbook") +
        ":admin -- <local|preview|production> <확인 코드|revoke>"
    );
    process.exitCode = 1;
  } else if (
    environment !== target ||
    (target !== "local" && process.env.VERCEL_ENV !== target)
  ) {
    console.error(
      "지정한 환경과 현재 연결된 환경이 다릅니다. 저장소를 확인하세요."
    );
    process.exitCode = 1;
  } else {
    try {
      await writeGrant(code, editor);
      console.log(
        target,
        code === "revoke"
          ? "관리 권한을 해제했습니다."
          : editor
            ? "이 브라우저에서 15분간 글을 관리할 수 있습니다."
            : "이 브라우저에서 15분간 메모를 삭제할 수 있습니다."
      );
    } catch {
      console.error(
        "승인 정보를 저장하지 못했습니다. 저장소 연결을 확인해 주세요."
      );
      process.exitCode = 1;
    }
  }
}
async function writeGrant(code, editor) {
  const path = editor ? editorGrant : localGrant;
  if (deviceOnly) throw new Error("Invalid approval");
  const grant =
    code === "revoke" ? null : { code, expiresAt: Date.now() + duration };
  const data = JSON.stringify(grant);
  if (target === "local") {
    await mkdir(dirname(path), { recursive: true });
    const tmp = path + "." + randomUUID();
    try {
      await writeFile(tmp, data, { flag: "wx", mode: 0o600 });
      await rename(tmp, path);
    } finally {
      await rm(tmp, { force: true });
    }
  } else {
    await put(editor ? editorGrantKey : grantKey, data, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
  }
}
