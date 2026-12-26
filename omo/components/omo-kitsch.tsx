"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue } from "framer-motion";
import { Grid2X2, Move, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import s from "./studio/game.module.css";

const flavors = [
  "TOMATO",
  "CHICKEN",
  "MUSHROOM",
  "VEGETABLE",
  "BEEF",
  "ONION",
  "POTATO",
  "CLAM",
  "BROCCOLI",
  "CELERY",
];
const colors = [
  "#fb817c",
  "#a3afff",
  "#ffbf69",
  "#85d6bb",
  "#d59aee",
  "#7bc9f2",
];
const animations = [s.bob, s.rock, s.pulse, ""];
const defaultCount = 32;

function createCans(count: number, seed: number) {
  return Array.from({ length: count }, (_, id) => ({
    id,
    label: flavors[(seed + id * 7) % flavors.length],
    color: colors[(id + Math.floor(id / 5) + seed) % colors.length],
    animation: (id + seed) % animations.length,
    selected: false,
    removed: false,
  }));
}
type Can = ReturnType<typeof createCans>[number];

function SoupCan({
  can,
  board,
  toggle,
  animate,
}: {
  can: Can;
  board: React.RefObject<HTMLDivElement>;
  toggle: () => void;
  animate: () => void;
}) {
  const dragged = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const ref = useRef<HTMLButtonElement>(null);
  function snap() {
    const current = ref.current!;
    const area = board.current!;
    const a = current.getBoundingClientRect();
    const bounds = area.getBoundingClientRect();
    for (const other of Array.from(area.children)) {
      if (other === current || other.tagName !== "BUTTON") continue;
      const b = other.getBoundingClientRect();
      if (Math.hypot(a.left - b.left, a.top - b.top) > 32) continue;
      const dx = b.left + (b.right + 10 <= bounds.right ? 10 : -10) - a.left;
      const dy = b.top + (b.top - 10 >= bounds.top ? -10 : 10) - a.top;
      x.set(x.get() + dx);
      y.set(y.get() + dy);
      break;
    }
  }
  return (
    <motion.button
      type="button"
      ref={ref}
      className={s.can}
      aria-label={"캔 " + (can.id + 1) + " " + can.label}
      aria-pressed={can.selected}
      drag
      dragMomentum={false}
      dragConstraints={board}
      dragElastic={0}
      onPointerDownCapture={() => {
        dragged.current = false;
      }}
      onDragStart={() => {
        dragged.current = true;
      }}
      onDragEnd={snap}
      whileDrag={{ zIndex: 5 }}
      onClick={(event) => {
        if (!dragged.current || !event.detail) toggle();
      }}
      onDoubleClick={animate}
      style={{ x, y, color: can.color }}
    >
      <span
        className={s.tin + " " + animations[can.animation]}
        style={{ animationDelay: -(can.id % 7) * 0.4 + "s" }}
      >
        <span>CAMPBELLS</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 14"
          shapeRendering="crispEdges"
          width="22"
          height="20"
        >
          <path
            fill="#433452"
            d="M3 0h4v2h2V0h4v2h2v6h-2v2h-2v2H9v2H7v-2H5v-2H3V8H1V2h2z"
          />
          <path fill="currentColor" d="M3 2h4v2h2V2h4v6h-2v2H9v2H7v-2H5V8H3z" />
          <path fill="#fff4de" d="M4 3h2v2H4z" />
        </svg>
        <span>{can.label}</span>
      </span>
    </motion.button>
  );
}

export default function OmoKitsch() {
  const [count, setCount] = useState(defaultCount);
  const [cans, setCans] = useState(() => createCans(defaultCount, 0));
  const [round, setRound] = useState(0);
  const [free, setFree] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const empty = cans.every((can) => can.removed);
  const selected = cans.filter((can) => can.selected).length;
  function reset() {
    setRound(round + 1);
    setCans(createCans(count, round + 1));
  }
  function animate(id?: number) {
    setCans((prev) =>
      prev.map((can) =>
        (id === undefined ? can.selected : can.id === id)
          ? { ...can, animation: (can.animation + 1) % animations.length }
          : can
      )
    );
  }

  return (
    <>
      <div className={s.panel}>
        <div className={s.actions}>
          <button onClick={() => setFree(!free)}>
            {free ? <Grid2X2 /> : <Move />}
            {free ? "그리드 모드" : "자유 배치 모드"}
          </button>
          <button onClick={() => animate()} disabled={!selected}>
            <Sparkles />
            애니메이션 변경
          </button>
          <button
            onClick={() =>
              setCans(
                cans.map((can) =>
                  can.selected
                    ? { ...can, removed: true, selected: false }
                    : can
                )
              )
            }
            disabled={!selected}
          >
            <Trash2 />
            선택 삭제 ({selected})
          </button>
          <button onClick={reset}>
            <RotateCcw />
            리셋
          </button>
        </div>
        <div className={s.range}>
          <label htmlFor="count">
            캔 개수 <b>{count}</b>
          </label>
          <input
            id="count"
            style={
              {
                "--filled": ((count - 1) / 99) * 100 + "%",
              } as React.CSSProperties
            }
            type="range"
            min="1"
            max="100"
            value={count}
            onChange={(e) => setCount(e.target.valueAsNumber)}
          />
          <button onClick={reset}>적용</button>
        </div>
      </div>
      <details className={s.help}>
        <summary>캔을 누르거나 끌어 보세요.</summary>두 번 누르면 움직임이
        바뀌어요. 캔을 가까이 끌어다 놓으면 서로 겹쳐져요. 여러 개를 선택해서
        한꺼번에 바꾸거나 지울 수도 있어요.
      </details>
      <div ref={board} className={s.board} data-free={free} key={round}>
        {/* Keep the original grid slots so deleting a can never moves another stack. */}
        {!empty &&
          cans.map((can) =>
            can.removed ? (
              <span key={can.id} className={s.empty} aria-hidden />
            ) : (
              <SoupCan
                key={can.id}
                can={can}
                board={board}
                toggle={() =>
                  setCans((prev) =>
                    prev.map((item) =>
                      item.id === can.id
                        ? { ...item, selected: !item.selected }
                        : item
                    )
                  )
                }
                animate={() => animate(can.id)}
              />
            )
          )}
        {empty && <p>리셋을 누르면 캔이 다시 생겨요.</p>}
      </div>
    </>
  );
}
