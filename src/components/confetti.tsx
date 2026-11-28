"use client";

import { useEffect } from "react";
import { CELEBRATE_COOKIE } from "@/lib/celebrate";

const DURATION = 3200; // ms
const COUNT = 160;

/**
 * A burst of confetti over the whole screen, in the theme's colors (accent and superset
 * colors), drawn on one canvas that removes itself when it's done. Skipped for people who
 * ask their device for reduced motion.
 */
export function confetti() {
  if (typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const style = getComputedStyle(document.documentElement);
  const colors = ["--color-accent", "--ss-1", "--ss-2", "--ss-3", "--ss-4"]
    .map((v) => style.getPropertyValue(v).trim())
    .filter(Boolean);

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

  // Two bursts from the lower corners, up and toward the middle, like party poppers.
  const pieces = Array.from({ length: COUNT }, (_, i) => {
    const left = i % 2 === 0;
    const angle = (left ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.9;
    const speed = 9 + Math.random() * 9;
    return {
      x: left ? -10 : w + 10,
      y: h * 0.85,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      flip: Math.random() * Math.PI,
      color: colors[i % colors.length] || "#fff",
      round: Math.random() < 0.3,
    };
  });

  const start = performance.now();
  let last = start;
  function frame(now: number) {
    const t = now - start;
    const dt = Math.min(2, (now - last) / 16.7); // in 60 fps frames, so speed doesn't depend on refresh rate
    last = now;
    ctx.clearRect(0, 0, w, h);
    // Fade out over the last 800 ms.
    ctx.globalAlpha = Math.max(0, Math.min(1, (DURATION - t) / 800));
    for (const p of pieces) {
      p.vy += 0.32 * dt; // gravity
      p.vx *= 0.985 ** dt; // air
      p.vy *= 0.985 ** dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.flip += 0.12 * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.flip)); // tumbling
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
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
