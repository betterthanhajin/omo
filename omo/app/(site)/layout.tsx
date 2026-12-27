"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { RoomIcon } from "@/components/studio/room-icon";
import { OmoHeader } from "@/components/omo-header";
import { screens } from "@/lib/navigation";
import guestbook from "@/public/studio-guestbook.png";
import game from "@/public/studio-game.png";
import roadmap from "@/public/studio-roadmap.png";
import s from "@/components/studio/studio.module.css";
import r from "@/components/studio/rooms.module.css";

const banners: Record<string, typeof game> = {
  "/guestbook": guestbook,
  "/game": game,
  "/road-map": roadmap,
};

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  const banner = banners[path];
  return (
    <div className={s.studio + " " + r.rooms}>
      <OmoHeader />
      <main key={path} className={r.main}>
        {banner ? (
          <div className={r.inner}>
            <div className={r.banner}>
              <Image src={banner} priority unoptimized alt="" />
            </div>
            <div className={s.titleRow}>
              <h1>
                <RoomIcon href={path} />
                {screens.find((item) => item.href === path)?.label}
              </h1>
            </div>
            {children}
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
