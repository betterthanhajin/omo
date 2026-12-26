import s from "./studio.module.css";

export function EmptyNotes({ saved }: { saved: boolean }) {
  return (
    <div className={s.empty} role="status">
      <svg
        aria-hidden
        viewBox="0 0 80 52"
        width="160"
        height="104"
        shapeRendering="crispEdges"
      >
        <path fill="var(--line)" d="M9 45h61v2H9zM3 43h5v1H3zm70 0h5v1h-5z" />
        <path
          fill="#ffc382"
          d="M13 11h2v3h3v2h-3v3h-2v-3h-3v-2h3zm49-6h1v2h2v1h-2v2h-1V8h-2V7h2z"
        />
        <path fill="#ab9ce9" d="M22 6h2v2h-2zm49 13h2v2h-2zm-64 7h2v2H7z" />
        <path fill="#8062af" d="M18 25h44v20H18zM13 22h54v3H13z" />
        <path
          fill="#27243f"
          stroke="#a69cd3"
          d="M27 30V10h2v2h3v2h3v2h10v-2h3v-2h3v-2h2v20z"
        />
        <path
          fill="#ff9995"
          d="M29 14h1v1h2v2h-3zm19 1h2v-1h1v3h-3zM39 24h2v1h-2z"
        />
        <path fill="#ffdf99" d="M32 20h3v4h-3zm13 0h3v4h-3z" />
        <path fill="#c0abf2" d="M18 28h44v3H18z" />
        <path fill="#9574ca" d="M18 31h44v12H18z" />
        <path fill="#59477e" d="M33 35h14v4H33z" />
        <path fill="#ffdbad" d="M34 35h12v2H34z" />
        <path fill="#393454" d="M27 28h7v4h-7zm19 0h7v4h-7z" />
        {saved ? (
          <g>
            <path fill="#d65a66" d="M52 24h8v14h-2v-2h-4v2h-2z" />
            <path fill="#ff9986" d="M52 24h8v8h-8z" />
          </g>
        ) : (
          <g>
            <path fill="#394372" d="M53 33h4v3h3v3h3v4h-4v-3h-3v-3h-3z" />
            <path
              fill="#7eaaff"
              fillOpacity=".75"
              stroke="#c4ddff"
              strokeWidth="2"
              d="M43 19h10v2h2v2h2v9h-2v2h-2v2H43v-2h-2v-2h-2v-9h2v-2h2z"
            />
            <path fill="white" d="M43 23h4v1h-3v3h-2v-3h1z" />
          </g>
        )}
      </svg>
      <strong>
        {saved ? "저장한 글이 없습니다." : "검색 결과가 없습니다."}
      </strong>
      <p>
        {saved
          ? "글을 읽다가 책갈피를 누르면 여기에 모여요."
          : "검색어를 바꾸거나 다른 태그를 선택해 보세요."}
      </p>
    </div>
  );
}
