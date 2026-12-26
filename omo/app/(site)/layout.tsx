"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { OmoHeader } from "@/components/omo-header";
import { screens } from "@/lib/navigation";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [switchEnabled, setSwitchEnabled] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  function handleSwitchToggle(enabled: boolean) {
    setSwitchEnabled(enabled);
    if (enabled) {
      const current = pathname === "/" ? "/board" : pathname;
      const index = screens.findIndex(({ href }) => href === current);
      router.push(screens[(index + 1) % screens.length].href);
    }
  }

  useEffect(() => {
    try {
      setIsDarkMode(localStorage.getItem("theme") === "dark");
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }, []);

  function toggleTheme() {
    setIsDarkMode(!isDarkMode);
    try {
      localStorage.setItem("theme", isDarkMode ? "light" : "dark");
    } catch {
      // Keep the preference for the current visit.
    }
  }

  useEffect(() => {
    const { body } = document;
    body.classList.toggle("dark-mode", isDarkMode);
    body.style.backgroundColor = isDarkMode ? "#111827" : "#ffffff";
    body.style.color = isDarkMode ? "black" : "#1f2937";
    return () => {
      body.classList.remove("dark-mode");
      body.style.removeProperty("background-color");
      body.style.removeProperty("color");
    };
  }, [isDarkMode]);

  return (
    <>
      <OmoHeader
        handleSwitchToggle={handleSwitchToggle}
        switchEnabled={switchEnabled}
        isDarkMode={isDarkMode}
        toggleTheme={toggleTheme}
      />
      <main
        key={pathname}
        className={`min-h-screen flex-grow w-full h-full overflow-y-scroll scrollbar-none ${isDarkMode ? "dark" : "light"}`}
      >
        <motion.div
          initial={{ opacity: 0, x: "-100%" }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "tween", ease: "anticipate", duration: 0.5 }}
          className="isolate w-full h-full"
        >
          {children}
        </motion.div>
      </main>
    </>
  );
}
