import { FolderIcon } from "./art";

const details: Record<string, React.ReactNode> = {
  "/guestbook": (
    <>
      <path fill="#d47b55" d="M1 5h22v15H1z" />
      <path fill="#ffcd87" d="M1 4h22v14H1z" />
      <path fill="#fff2c7" d="M1 4h22v2h-3v2h-3v2h-3v2h-4v-2H7V8H4V6H1z" />
      <path
        fill="#bb624f"
        d="M1 6h3v2H1zm3 2h3v2H4zm3 2h3v2H7zm7 0h3v2h-3zm3-2h3v2h-3zm3-2h3v2h-3z"
      />
      <path fill="#e65b70" d="M9 10h6v5H9z" />
      <path fill="#ffa297" d="M10 10h3v2h-3z" />
    </>
  ),
  "/game": (
    <>
      <path fill="#8d80b9" d="M4 2h16v3h-1v14h1v3H4v-3h1V5H4z" />
      <path fill="#f97787" d="M5 5h14v14H5z" />
      <path fill="#fff0c7" d="M5 9h14v8H5z" />
      <path fill="#e14762" d="M9 10h2v1h2v-1h2v4h-2v2h-2v-2H9z" />
      <path fill="#e3defd" d="M4 2h16v2H4zm0 17h16v2H4z" />
      <path fill="white" opacity=".5" d="M6 3h2v18H6z" />
    </>
  ),
  "/road-map": (
    <>
      <path fill="#62b590" d="M2 17h3v-3h4v-2h4v2h5v3h3v2h2v2H1v-2h1z" />
      <path fill="#95ebbd" d="M2 17h3v-3h4v-2h4v2h-2v2H7v2H2z" />
      <path fill="#e3e0ff" d="M9 2h2v13H9z" />
      <path fill="#fe8379" d="M11 3h6v2h5v6h-6V9h-5z" />
      <path
        fill="#ffcd83"
        d="M11 3h6v2h-6zm0 12h3v2h-3zm3 2h3v2h-3zm-4 2h4v2h-4z"
      />
    </>
  ),
  "/space": (
    <>
      <path
        fill="#ac8be3"
        d="M8 5h7v2h3v3h2v6h-2v3h-3v2H8v-2H5v-3H3v-6h2V7h3z"
      />
      <path fill="#6d62ae" d="M5 16h9v-2h4v-4h2v6h-2v3h-3v2H8v-2H5z" />
      <path fill="#ebd2ff" d="M5 8h3V6h5v2H9v2H7v2H5z" />
      <path
        fill="#ffcc8b"
        d="M1 15h2v2h5v-2h5v-2h4v-2h4V9h2v4h-4v2h-4v2h-5v2H1zM19 1h2v2h2v2h-2v2h-2V5h-2V3h2z"
      />
    </>
  ),
};

export function RoomIcon({
  href,
  active = false,
}: {
  href: string;
  active?: boolean;
}) {
  if (href === "/board") return <FolderIcon index={0} open={active} />;
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {details[href]}
    </svg>
  );
}
