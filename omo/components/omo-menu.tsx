"use client";
import { useRef } from "react";
import { MenuIcon } from "lucide-react";
import { OmoSidebar } from "./omo-sidebar";

export function OmoMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label="메뉴 열기"
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          dialog.current?.showModal();
        }}
      >
        <MenuIcon />
      </button>
      <OmoSidebar dialog={dialog} />
    </>
  );
}
