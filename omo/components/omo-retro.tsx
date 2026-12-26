import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { StudioScene } from "./studio/art";
import r from "./studio/rooms.module.css";

export default function OmoRetro() {
  const router = useRouter();
  return (
    <div className={r.intro}>
      <Link
        href="/board"
        replace
        aria-label="게시판 열기"
        onMouseEnter={() => router.replace("/board")}
      >
        <StudioScene priority />
        <span>
          작업실 열기 <ChevronRight aria-hidden size={17} />
        </span>
      </Link>
    </div>
  );
}
