import Image from "next/image";
import Link from "next/link";
import studio from "@/public/studio.png";
import styles from "./studio.module.css";

export function Wordmark() {
  return (
    <Link href="/board" aria-label="omo 홈" className={styles.logo}>
      <svg
        aria-hidden="true"
        viewBox="0 0 74 24"
        shapeRendering="crispEdges"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M4 6h10v2h3v12h-3v2H4v-2H1V8h3zm2 4v8h6v-8zm41-4h10v2h3v12h-3v2H47v-2h-3V8h3zm2 4v8h6v-8z"
        />
        <path d="M20 6h9v2h4V6h6v2h3v14h-5V10h-4v12h-5V10h-3v12h-5z" />
        <path
          fill="#ffc478"
          d="M66 0h2v4h2v2h3v2h-3v2h-2v4h-2v-4h-2V8h-3V6h3V4h2z"
        />
      </svg>
    </Link>
  );
}

export function StudioScene({ priority = false }: { priority?: boolean }) {
  return (
    <div className={styles.scene}>
      <Image
        src={studio}
        priority={priority}
        unoptimized
        alt="창밖 야경을 바라보는 고양이와 불이 켜진 작업 책상"
      />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
    </div>
  );
}

const palettes = [
  ["#92acf4", "#576dc7"],
  ["#ffcc86", "#cf7658"],
  ["#c597eb", "#815eb9"],
  ["#88d6b1", "#419c83"],
];
export function FolderIcon({ index, open }: { index: number; open: boolean }) {
  const [light, shade] = palettes[index % palettes.length];
  return (
    <svg
      width="25"
      height="23"
      viewBox="0 0 24 20"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill={shade} d="M1 3h2V1h7v2h2v1h9v2h1v12H2v-1H1Z" />
      <path fill="#fff3cd" d="M4 6h15v7H4Z" />
      <path
        fill={light}
        d={
          open
            ? "M1 18v-2H2v-4h1V9h1V8h19v4h-1v4h-1v2Z"
            : "M1 6h20v2h1v9h-1v1H2v-1H1Z"
        }
      />
      <path fill="#fff" opacity=".45" d="M4 8h17v1H4Z" />
    </svg>
  );
}

export function NoteIcon({ index }: { index: number }) {
  return (
    <svg
      width="14"
      height="17"
      viewBox="0 0 14 17"
      shapeRendering="crispEdges"
      fill={palettes[index % palettes.length][0]}
      aria-hidden="true"
    >
      <path d="M1 1h8v1h2v2h2v12H1ZM2 2v13h10V6H8V2Z" fillRule="evenodd" />
      <path d="M4 8h6v1H4zm0 3h5v1H4z" />
    </svg>
  );
}
