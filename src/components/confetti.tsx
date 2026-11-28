"use client";

import { useEffect } from "react";
import { CELEBRATE_COOKIE } from "@/lib/celebrate";

const DURATION = 5500; // ms
const FADE = 1200; // ms, at the end

type Piece = {
  at: number; // ms after start when it appears
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  sway: number;
  color: string;
  shape: "rect" | "circle" | "streamer";
};

/**
 * A big celebration over the whole screen, in the theme's colors (accent and superset
 * colors, plus white and gold): party-popper bursts from both bottom corners, a second
 * round, a blast from the middle, then a shower falling from the top. One canvas that
 * removes itself when it's done. Skipped for people who ask their device for reduced motion.
 */
export function confetti() {
  if (typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const style = getComputedStyle(document.documentElement);
  const colors = [
    ...["--color-accent", "--ss-1", "--ss-2", "--ss-3", "--ss-4"].map((v) => style.getPropertyValue(v).trim()).filter(Boolean),
    "#ffffff",
    "#fde047",
  ];

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "100" });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
  // Bigger screens get more, so it fills a desktop too.
  const scale = Math.min(2, Math.max(1, (w * h) / (390 * 844)));

  function piece(at: number, x: number, y: number, angle: number, speed: number): Piece {
    const shape = Math.random() < 0.18 ? "streamer" : Math.random() < 0.3 ? "circle" : "rect";
    const size = rand(6, 12);
    return {
      at,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      w: shape === "streamer" ? size * 0.5 : size,
      h: shape === "streamer" ? size * 2.4 : size * 0.55,
      rot: rand(0, Math.PI * 2),
      spin: rand(-0.25, 0.25),
      flip: rand(0, Math.PI * 2),
      flipSpeed: rand(0.08, 0.2),
      sway: rand(0, Math.PI * 2),
      color: pick(colors),
      shape,
    };
  }

  const deg = Math.PI / 180;
  const pieces: Piece[] = [];
  // Party poppers from both bottom corners, twice.
  for (const at of [0, 450]) {
    for (let i = 0; i < 130 * scale; i++) {
      const left = i % 2 === 0;
      pieces.push(piece(at, left ? -10 : w + 10, h * 0.9, (left ? -62 : -118) * deg + rand(-0.5, 0.5), rand(12, 26)));
    }
  }
  // A blast from the middle.
  for (let i = 0; i < 110 * scale; i++) {
    pieces.push(piece(250, w / 2, h * 0.55, rand(-170, -10) * deg, rand(6, 20)));
  }
  // A shower falling from above the top edge.
  for (let i = 0; i < 220 * scale; i++) {
    pieces.push(piece(rand(600, 2200), rand(-20, w + 20), rand(-80, -10), rand(80, 100) * deg, rand(1, 4)));
  }

  const start = performance.now();
  let last = start;
  function frame(now: number) {
    const t = now - start;
    const dt = Math.min(2, (now - last) / 16.7); // in 60 fps frames, so speed doesn't depend on refresh rate
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, Math.min(1, (DURATION - t) / FADE));
    for (const p of pieces) {
      if (t < p.at) continue;
      p.vy += 0.3 * dt; // gravity
      p.vx *= 0.982 ** dt; // air
      p.vy *= 0.982 ** dt;
      p.sway += 0.05 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.6) * dt; // a little side-to-side flutter as it falls
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.flip += p.flipSpeed * dt;
      if (p.y > h + 40) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.flip)); // tumbling
      ctx.fillStyle = p.color;
      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (t < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}

/** Fires confetti once if a workout was just finished (the cookie finishWorkout sets). */
export function Celebrate() {
  useEffect(() => {
    if (!document.cookie.split("; ").some((c) => c === `${CELEBRATE_COOKIE}=1`)) return;
    document.cookie = `${CELEBRATE_COOKIE}=; path=/; max-age=0`;
    confetti();
  }, []);
  return null;
}
