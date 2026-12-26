"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { screens } from "@/lib/navigation";

export function OmoSidebar({
  isOpen,
  onClose,
  isDarkMode,
}: {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}) {
  const pathname = usePathname();

  function handleMenuKey(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const items =
      event.currentTarget.querySelectorAll<HTMLElement>("button, a");
    const first = items[0];
    const last = items[items.length - 1];
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const themeStyles = {
    sidebarBg: isDarkMode ? "#111827" : "#f3f4f6",
    sidebarText: isDarkMode ? "#e5e7eb" : "#1f2937",
    sidebarHover: isDarkMode ? "#374151" : "#e5e7eb",
  };

  return (
    <>
      <style jsx>{`
        /* 사이드바 스타일 */
        .sidebar {
          position: fixed;
          top: 0;
          left: ${isOpen ? "0" : "-300px"};
          width: 250px;
          height: 100vh;
          background-color: ${themeStyles.sidebarBg};
          transition: left 0.3s ease;
          z-index: 100;
          box-shadow: ${isOpen ? "0 0 10px rgba(0,0,0,0.2)" : "none"};
          padding-top: 60px;
        }

        .sidebar-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background-color: rgba(0, 0, 0, 0.5);
          z-index: 60;
          display: ${isOpen ? "block" : "none"};
        }

        .sidebar-item {
          padding: 15px 20px;
          display: block;
          color: ${themeStyles.sidebarText};
          transition: background-color 0.2s;
          font-weight: 500;
        }

        .sidebar-item:hover {
          background-color: ${themeStyles.sidebarHover};
        }

        .sidebar-close {
          position: absolute;
          top: 15px;
          right: 15px;
          cursor: pointer;
          color: ${themeStyles.sidebarText};
        }
      `}</style>

      {/* 사이드바 오버레이 */}
      <div className="sidebar-overlay" onClick={onClose}></div>

      {/* 사이드바 */}
      <nav
        className="sidebar p-4"
        aria-label="메인 메뉴"
        onKeyDown={handleMenuKey}
      >
        <button
          type="button"
          autoFocus
          aria-label="메뉴 닫기"
          className="sidebar-close"
          onClick={onClose}
        >
          <X size={24} />
        </button>
        {screens.map(({ href, name }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="sidebar-item block p-2"
            onClick={onClose}
          >
            {name}
          </Link>
        ))}
      </nav>
    </>
  );
}
