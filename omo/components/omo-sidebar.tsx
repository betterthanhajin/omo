import { X, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { screens } from "@/lib/navigation";
import { RoomIcon } from "./studio/room-icon";
import { ThemeToggle } from "./studio/theme";
import r from "./studio/rooms.module.css";

export function StudioLinks({ onClose }: { onClose?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="메인 메뉴" className={onClose ? r.mobileLinks : r.tabs}>
      {screens.map(({ href, name, label }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            aria-label={label + " " + name}
            aria-current={active ? "page" : undefined}
            onClick={onClose}
          >
            <RoomIcon href={href} active={active} />
            {label}
            {onClose &&
              (active ? (
                <span>현재</span>
              ) : (
                <ChevronRight size={16} aria-hidden />
              ))}
          </Link>
        );
      })}
    </nav>
  );
}

export function OmoSidebar({
  dialog,
}: {
  dialog: React.RefObject<HTMLDialogElement>;
}) {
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
        <StudioLinks onClose={close} />
        <div className={r.horizon} aria-hidden="true" />
      </div>
    </dialog>
  );
}
