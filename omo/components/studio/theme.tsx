"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const Theme = createContext({ dark: true, toggle: () => {} });

export function StudioTheme({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme !== "light");
  }, []);
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* Keep the current visit usable without storage. */
    }
  }
  return <Theme.Provider value={{ dark, toggle }}>{children}</Theme.Provider>;
}

export function ThemeToggle({ className }: { className?: string }) {
  const { dark, toggle } = useContext(Theme);
  const Icon = dark ? Moon : Sun;
  return (
    <button
      type="button"
      className={className}
      aria-label="다크 모드"
      title={dark ? "밝은 모드로 전환" : "다크 모드로 전환"}
      aria-pressed={dark}
      onClick={toggle}
    >
      <Icon size={20} aria-hidden />
    </button>
  );
}
