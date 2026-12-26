"use client";
import { useEffect, useRef } from "react";
import { MenuIcon } from "lucide-react";
import { OmoSidebar } from "./omo-sidebar";

export function OmoMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const wide = matchMedia("(min-width: 950px)");
    function closeOnResize() {
      if (wide.matches) dialog.current?.close();
    }
    wide.addEventListener("change", closeOnResize);
    return () => wide.removeEventListener("change", closeOnResize);
  }, []);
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
