"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import skyline from "@/public/studio-sky.png";
import s from "./studio/sky.module.css";

type Point = { x: number; y: number };
type Star = Point & { phase: number; size: number };

export default function StarBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx = context;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stars: Star[] = [];
    const shots: (Point & { start: number })[] = [];
    let frame = 0;
    let next = 0;
    function paint(time: number) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const { x, y, size, phase } of stars) {
        ctx.fillStyle = phase < 3 ? "#fff3c4" : "#bec6ff";
        ctx.globalAlpha = 0.68 + 0.3 * Math.sin(time * 0.0018 + phase);
        ctx.fillRect(Math.floor(x), Math.floor(y), size, size);
        if (size === 3) {
          ctx.fillRect(Math.floor(x) - 2, Math.floor(y) + 1, 7, 1);
          ctx.fillRect(Math.floor(x) + 1, Math.floor(y) - 2, 1, 7);
        }
      }
      if (motion.matches) return;
      if (time >= next) {
        shots.push({
          x: canvas.width * (0.5 + 0.5 * Math.random()),
          y: canvas.height * 0.32 * Math.random(),
          start: time,
        });
        next = time + 4200;
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const shot = shots[i],
          progress = (time - shot.start) / 1100;
        if (progress >= 1) {
          shots.splice(i, 1);
          continue;
        }
        ctx.fillStyle = "#ffeebc";
        const x = Math.floor(shot.x - progress * 180),
          y = Math.floor(shot.y + progress * 102);
        for (let j = 0; j < 24; j++) {
          ctx.globalAlpha = (1 - progress) * (1 - j / 24);
          ctx.fillRect(x + 2 * j, y - j, j === 0 ? 4 : 2, j === 0 ? 4 : 2);
        }
      }
      frame = requestAnimationFrame(paint);
    }
    function resize() {
      cancelAnimationFrame(frame);
      if (!canvas.isConnected || !canvas.clientWidth || !canvas.clientHeight)
        return;
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      stars.length = 0;
      shots.length = 0;
      for (let i = 0; i < (canvas.width * canvas.height) / 2100; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height * 0.92,
          phase: Math.random() * 6.28,
          size: i % 15 === 0 ? 3 : i % 3 === 0 ? 2 : 1,
        });
      }
      paint(performance.now());
    }
    function repel(event: PointerEvent) {
      if (motion.matches) return;
      for (const star of stars) {
        const dx = star.x - event.offsetX,
          dy = star.y - event.offsetY;
        const distance = Math.hypot(dx, dy);
        if (distance < 80) {
          const force = (80 - distance) / 1600;
          star.x += dx * force;
          star.y += dy * force;
        }
      }
    }
    function shoot(event: MouseEvent) {
      const x = event.detail ? event.offsetX : canvas.width * 0.65;
      const y = event.detail ? event.offsetY : canvas.height * 0.4;
      if (motion.matches) {
        stars.push({ x, y, size: 3, phase: 1 });
        paint(0);
      } else shots.push({ x, y, start: performance.now() });
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion.addEventListener("change", resize);
    canvas.addEventListener("pointermove", repel);
    canvas.addEventListener("click", shoot);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", resize);
      canvas.removeEventListener("pointermove", repel);
      canvas.removeEventListener("click", shoot);
    };
  }, []);
  return (
    <div className={s.sky}>
      <canvas
        aria-label="밤하늘에 별 띄우기"
        role="button"
        tabIndex={0}
        ref={canvasRef}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.currentTarget.click();
          }
        }}
      />
      <Image src={skyline} priority unoptimized alt="" />
      <div>
        <h1>별빛 정원</h1>
        <p>밤하늘을 눌러 별을 띄워 보세요.</p>
      </div>
    </div>
  );
}
