import { X, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { screens } from "@/lib/navigation";
import { FolderIcon } from "./studio/art";
import { ThemeToggle } from "./studio/theme";
import r from "./studio/rooms.module.css";

export function OmoSidebar({
  dialog,
}: {
  dialog: React.RefObject<HTMLDialogElement>;
}) {
  const pathname = usePathname();
  const close = () => dialog.current?.close();
  function trapFocus(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const items =
      event.currentTarget.querySelectorAll<HTMLElement>("button, a");
    const first = items[0],
      last = items[items.length - 1];
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
  return (
    <dialog
      ref={dialog}
      className={r.drawer}
      aria-label="작업실 메뉴"
      onKeyDown={trapFocus}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div>
        <div className={r.tools}>
          <button type="button" aria-label="메뉴 닫기" onClick={close}>
            <X />
          </button>
          <strong>메뉴</strong>
          <ThemeToggle />
        </div>
        <nav aria-label="메인 메뉴">
          {screens.map(({ href, name, label }, i) => {
            const active = href === pathname;
            return (
              <Link
                key={name}
                href={href}
                aria-label={label + " " + name}
                aria-current={active ? "page" : undefined}
                onClick={close}
              >
                <FolderIcon index={i} open={active} />
                {label}
                {active ? (
                  <span>현재</span>
                ) : (
                  <ChevronRight size={16} aria-hidden />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </dialog>
  );
}
