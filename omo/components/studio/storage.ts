"use client";

import { useEffect, useState } from "react";

const BOOKMARKS = "omo.bookmarks.v1";
const FOLDERS = "omo.folders.v1";

function readList(storage: Storage, key: string) {
  const raw = storage.getItem(key);
  if (raw === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // A future save can repair malformed data. Storage permission errors still propagate.
    return null;
  }
  return Array.isArray(parsed) && parsed.every((v) => typeof v === "string")
    ? new Set<string>(parsed)
    : null;
}

export function useBookmarks() {
  const [saved, setSaved] = useState(new Set<string>());
  const [error, setError] = useState(false);
  useEffect(() => {
    function refresh() {
      try {
        setSaved(readList(window.localStorage, BOOKMARKS) ?? new Set<string>());
      } catch {
        setSaved(new Set<string>());
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  function toggle(id: string) {
    try {
      const updated =
        readList(window.localStorage, BOOKMARKS) ?? new Set<string>();
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      window.localStorage.setItem(
        BOOKMARKS,
        JSON.stringify(Array.from(updated))
      );
      setSaved(updated);
      setError(false);
    } catch {
      setError(true);
    }
  }
  return { saved, toggle, error };
}

export function useFolders(names: string[]) {
  const [open, setOpen] = useState(() => new Set(names.slice(0, 1)));
  useEffect(() => {
    try {
      const previous = readList(window.sessionStorage, FOLDERS);
      if (previous) setOpen(previous);
    } catch {
      /* No session storage in some private contexts. */
    }
  }, []);
  function change(next: Set<string>) {
    setOpen(next);
    try {
      window.sessionStorage.setItem(FOLDERS, JSON.stringify(Array.from(next)));
    } catch {
      /* Keep this visit functional. */
    }
  }
  function toggle(name: string) {
    const next = new Set(open);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    change(next);
  }
  const expanded = names.every((name) => open.has(name));
  return {
    open,
    toggle,
    expanded,
    toggleAll: () => change(new Set(expanded ? [] : names)),
  };
}
