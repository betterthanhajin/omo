import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { screens } from "@/lib/navigation";
import { OmoMenu } from "./omo-menu";
import { Wordmark } from "./studio/art";
import { ThemeToggle } from "./studio/theme";
import s from "./studio/studio.module.css";
import r from "./studio/rooms.module.css";

export function OmoHeader() {
  const path = usePathname();
  const router = useRouter();
  const [enabled, setEnabled] = useState(true);
  const next =
    screens[
      (screens.findIndex(({ href }) => href === path) + 1) % screens.length
    ];
  return (
    <header className={s.header + " " + r.top}>
      <Wordmark />
      <div className={s.icons}>
        <label
          className={r.switch}
          title={"켤 때 " + next.label + " 화면으로 이동"}
        >
          <input
            type="checkbox"
            checked={enabled}
            aria-label="켤 때 다음 화면으로 이동"
            onChange={(e) => {
              setEnabled(e.target.checked);
              if (e.target.checked) router.push(next.href);
            }}
          />
          <span aria-hidden />
        </label>
        <ThemeToggle />
        <OmoMenu />
      </div>
    </header>
  );
}
