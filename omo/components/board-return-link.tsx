"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// The project's DOM types predate the Navigation API.
type BrowserNavigation = {
  currentEntry: { index: number } | null;
  entries(): { url: string | null }[];
};

export function BoardReturnLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      replace
      aria-label="목록"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;

        // Direct links and new tabs must work even without accessible history.
        const { navigation } = window as Window & {
          navigation?: BrowserNavigation;
        };
        if (!navigation?.currentEntry) return;
        const previous =
          navigation.entries()[navigation.currentEntry.index - 1];
        if (previous?.url === event.currentTarget.href) {
          event.preventDefault();
          window.history.back();
        }
      }}
    >
      <ArrowLeft size={18} />
      <span>목록</span>
    </Link>
  );
}
