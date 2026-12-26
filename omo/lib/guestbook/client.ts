import {
  applyChange,
  emptyBook,
  GuestbookError,
  readBook,
  visibleNotes,
  type Change,
  type Note,
  type View,
} from "./model";

const localKey = "omo.guestbook.device.v1";
const orderKey = (mode: View["mode"]) => "omo.guestbook.order." + mode;

function deviceNotes(change?: Change): View {
  const raw = localStorage.getItem(localKey);
  let book = raw === null ? emptyBook() : readBook(raw);
  if (change) {
    book = applyChange(book, change, "device");
    localStorage.setItem(localKey, JSON.stringify(book));
  }
  return { mode: "device", notes: visibleNotes(book, "device") };
}

async function request(change?: Change, signal?: AbortSignal): Promise<View> {
  const response = await fetch("/api/guestbook", {
    method: change?.method ?? "GET",
    cache: "no-store",
    signal,
    ...(change
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change),
        }
      : {}),
  });
  if (!response.ok) throw new GuestbookError(response.status);
  const view: View = await response.json();
  if (view.mode === "device" && !change) return deviceNotes();
  if (view.mode !== "shared" || !Array.isArray(view.notes))
    throw new GuestbookError(503);
  return view;
}

function sorted(view: View): View {
  try {
    const ids: number[] = JSON.parse(
      localStorage.getItem(orderKey(view.mode)) ?? "[]"
    );
    const order = new Map(ids.map((id, index) => [id, index]));
    // Notes added after a reorder still appear at the top.
    view.notes.sort(
      (a, b) => (order.get(a.id) ?? -1) - (order.get(b.id) ?? -1)
    );
  } catch {
    /* Ordering is optional when storage is unavailable. */
  }
  return view;
}

export function rememberOrder(mode: View["mode"], items: Note[]) {
  localStorage.setItem(orderKey(mode), JSON.stringify(items.map((n) => n.id)));
}

export async function loadNotes(signal: AbortSignal) {
  // Serialize first visits so a second tab cannot replace the first author cookie.
  const load = () => request(undefined, signal);
  return sorted(
    await (navigator.locks
      ? navigator.locks.request("omo.guestbook.first-load", { signal }, load)
      : load())
  );
}

export async function saveNote(mode: View["mode"], change: Change) {
  if (mode === "shared") return sorted(await request(change));
  const update = () => deviceNotes(change);
  return sorted(
    navigator.locks ? await navigator.locks.request(localKey, update) : update()
  );
}

export function messageFor(error: unknown) {
  if (error instanceof GuestbookError) {
    switch (error.status) {
      case 400:
        return "메모를 1자에서 300자 사이로 적어 주세요.";
      case 403:
        return "작성한 브라우저에서 쿠키를 허용한 뒤 다시 시도해 주세요.";
      case 404:
        return "이미 삭제된 메모예요. 새로고침해 주세요.";
      case 409:
        return "다른 곳에서 바뀐 메모예요. 수정한 내용을 복사한 뒤 새로고침해 주세요.";
      case 422:
        return "내용을 입력하고 링크는 두 개까지만 넣어 주세요.";
      case 429:
        return "같은 내용이 반복되거나 요청이 많아요. 1분 뒤에 다시 시도해 주세요.";
      case 507:
        return "방명록이 가득 찼어요. 운영자에게 알려 주세요.";
    }
  }
  return "저장하지 못했어요. 입력한 내용을 확인하고 다시 시도해 주세요.";
}
