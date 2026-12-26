import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const colors = [
  "rgba(255, 107, 107, 0.5)",
  "rgba(78, 205, 196, 0.5)",
  "rgba(69, 183, 209, 0.5)",
  "rgba(253, 203, 110, 0.5)",
  "rgba(108, 92, 231, 0.5)",
  "rgba(85, 230, 193, 0.5)",
];

export default function OmoRetro() {
  const router = useRouter();
  const [tiles, setTiles] = useState<string[]>([]);

  useEffect(() => {
    setTiles(
      Array.from(
        { length: 128 },
        () => colors[Math.floor(Math.random() * colors.length)]
      )
    );
  }, []);

  return (
    <Link
      href="/board"
      replace
      aria-label="게시판 열기"
      onMouseEnter={() => router.replace("/board")}
      className="block relative h-full bg-gradient-to-br bg-pink-400 overflow-x-hidden"
      style={{ transition: "background-color 0.5s ease-in-out" }}
    >
      <div className="absolute bottom-0 left-0 right-0 h-full grid grid-cols-8 grid-rows-8">
        {tiles.map((backgroundColor, index) => (
          <div key={index} style={{ backgroundColor, opacity: 0.2 }} />
        ))}
      </div>
    </Link>
  );
}
