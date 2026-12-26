"use client";
import { useState, useRef, useEffect } from "react";
import { MenuIcon } from "lucide-react";
import { OmoSidebar } from "./omo-sidebar";

export function OmoMenu({ isDarkMode }: { isDarkMode: boolean }) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);

  function closeSidebar() {
    setSidebarOpen(false);
    menuRef.current?.focus();
  }

  useEffect(() => {
    if (!isSidebarOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeSidebar();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isSidebarOpen]);

  return (
    <>
      {/* 사이드바 컴포넌트 */}
      {isSidebarOpen && (
        <OmoSidebar
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
          isDarkMode={isDarkMode}
        />
      )}

      <button
        ref={menuRef}
        type="button"
        aria-label="메뉴 열기"
        aria-expanded={isSidebarOpen}
        onClick={() => setSidebarOpen(true)}
      >
        <MenuIcon />
      </button>
    </>
  );
}
