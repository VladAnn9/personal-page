"use client";

import { useEffect, useRef } from "react";

/* Living background — a quiet net of points that drifts on its own and
   bends away from the cursor; displaced nodes and their lines pick up the
   accent. Canvas 2D, a few hundred points. Reduced motion: one static frame. */

const SPACING = 64;
const RADIUS = 170; // cursor influence, px
const PUSH = 30; // max displacement, px

type Pt = { bx: number; by: number; px: number; py: number; ox: number; oy: number; ph: number };

export default function Background() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let pts: Pt[] = [];
    let cols = 0;
    let rows = 0;
    const cursor = { x: -1e4, y: -1e4 };
    const waves: { x: number; y: number; t0: number }[] = []; // click pulses
    // the portrait is an opaque rectangle over the net — fade the net out
    // around it so the net dissolves before the rectangle edge can show
    const hole = { x: 0, y: 0, r0: 0, r1: 1 };
    let holeGrad: CanvasGradient | null = null;
    // falling comet — rare accent streak across the full screen; drawn before
    // the portrait hole is erased, so it passes behind the bust
    const TAIL_MS = 160; // trail = this many ms of travel
    const comet = { on: false, x: 0, y: 0, vx: 0, vy: 0, nextAt: 3000 };
    let lastT = 0;

    const build = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = innerWidth;
      const h = innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / SPACING) + 1;
      rows = Math.ceil(h / SPACING) + 1;
      const rect = document.querySelector(".portrait")?.getBoundingClientRect();
      if (rect) {
        hole.x = rect.left + rect.width / 2;
        hole.y = rect.top + rect.height / 2;
        // past the rect's half-diagonal, so no line survives to its corners
        const halfDiag = Math.hypot(rect.width, rect.height) / 2;
        hole.r0 = halfDiag * 0.55;
        hole.r1 = halfDiag * 1.08;
        holeGrad = ctx.createRadialGradient(hole.x, hole.y, hole.r0, hole.x, hole.y, hole.r1);
        holeGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
        holeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      }
      pts = [];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++)
          pts.push({
            bx: i * SPACING,
            by: j * SPACING,
            px: i * SPACING,
            py: j * SPACING,
            ox: 0,
            oy: 0,
            ph: ((i * 7 + j * 13) % 97) / 97 * Math.PI * 2,
          });
    };

    const step = (t: number, animate: boolean) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (waves.length && t - waves[0].t0 > 1100) waves.shift();

      for (const p of pts) {
        const ix = animate ? Math.sin(t * 0.0006 + p.ph) * 2.4 : 0;
        const iy = animate ? Math.cos(t * 0.0005 + p.ph * 1.7) * 2.4 : 0;
        const dx = p.bx - cursor.x;
        const dy = p.by - cursor.y;
        const dist = Math.hypot(dx, dy);
        let tx = 0;
        let ty = 0;
        if (dist < RADIUS && dist > 0.01) {
          const f = (1 - dist / RADIUS) ** 2 * PUSH;
          tx = (dx / dist) * f;
          ty = (dy / dist) * f;
        }
        for (const w of waves) {
          // expanding ring: gaussian band around radius r, fading with age
          const age = t - w.t0;
          const wdx = p.bx - w.x;
          const wdy = p.by - w.y;
          const wd = Math.hypot(wdx, wdy) || 1;
          const r = age * 0.5;
          const g = Math.exp(-(((wd - r) / 80) ** 2)) * (1 - age / 1100) * 34;
          tx += (wdx / wd) * g;
          ty += (wdy / wd) * g;
        }
        p.ox += (tx - p.ox) * 0.1;
        p.oy += (ty - p.oy) * 0.1;
        p.px = p.bx + ix + p.ox;
        p.py = p.by + iy + p.oy;
      }

      const prox = (p: Pt) => Math.min(1, (Math.hypot(p.ox, p.oy) / PUSH) * 2.2);

      // quiet base net in one batched path
      ctx.beginPath();
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const a = pts[j * cols + i];
          if (i < cols - 1) {
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(pts[j * cols + i + 1].px, pts[j * cols + i + 1].py);
          }
          if (j < rows - 1) {
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(pts[(j + 1) * cols + i].px, pts[(j + 1) * cols + i].py);
          }
        }
      ctx.strokeStyle = "rgba(232, 228, 222, 0.055)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // accent on the bent parts near the cursor
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const a = pts[j * cols + i];
          const pa = prox(a);
          if (i < cols - 1) {
            const b = pts[j * cols + i + 1];
            const k = Math.max(pa, prox(b));
            if (k > 0.04) {
              ctx.strokeStyle = `rgba(255, 92, 31, ${(0.22 * k).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.px, a.py);
              ctx.lineTo(b.px, b.py);
              ctx.stroke();
            }
          }
          if (j < rows - 1) {
            const b = pts[(j + 1) * cols + i];
            const k = Math.max(pa, prox(b));
            if (k > 0.04) {
              ctx.strokeStyle = `rgba(255, 92, 31, ${(0.22 * k).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.px, a.py);
              ctx.lineTo(b.px, b.py);
              ctx.stroke();
            }
          }
        }

      for (const p of pts) {
        const k = prox(p);
        ctx.fillStyle =
          k > 0.04
            ? `rgba(255, 92, 31, ${(0.12 + 0.3 * k).toFixed(3)})`
            : "rgba(232, 228, 222, 0.14)";
        ctx.fillRect(p.px - 0.75, p.py - 0.75, 1.5, 1.5);
      }

      if (animate) {
        const dt = Math.min(t - lastT || 16, 48);
        if (!comet.on && t >= comet.nextAt) {
          const ang = ((32 + Math.random() * 26) * Math.PI) / 180; // 32–58° below horizontal
          const dir = Math.random() < 0.5 ? 1 : -1;
          const speed = 0.9 + Math.random() * 0.5; // px/ms
          comet.vx = Math.cos(ang) * speed * dir;
          comet.vy = Math.sin(ang) * speed;
          comet.x =
            dir > 0
              ? Math.random() * innerWidth * 0.7 - innerWidth * 0.2
              : innerWidth * 0.5 + Math.random() * innerWidth * 0.7;
          comet.y = -comet.vy * TAIL_MS - 8; // whole trail starts above the fold
          comet.on = true;
        }
        if (comet.on) {
          comet.x += comet.vx * dt;
          comet.y += comet.vy * dt;
          const tailX = comet.x - comet.vx * TAIL_MS;
          const tailY = comet.y - comet.vy * TAIL_MS;
          const grad = ctx.createLinearGradient(tailX, tailY, comet.x, comet.y);
          grad.addColorStop(0, "rgba(255, 92, 31, 0)");
          grad.addColorStop(0.7, "rgba(255, 92, 31, 0.28)");
          grad.addColorStop(1, "rgba(255, 92, 31, 0.6)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.3;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(comet.x, comet.y);
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 214, 186, 0.9)"; // hot head
          ctx.beginPath();
          ctx.arc(comet.x, comet.y, 1.4, 0, Math.PI * 2);
          ctx.fill();
          if (
            Math.min(comet.x, tailX) > innerWidth + 20 ||
            Math.max(comet.x, tailX) < -20 ||
            Math.min(comet.y, tailY) > innerHeight + 20
          ) {
            comet.on = false;
            comet.nextAt = t + 5000 + Math.random() * 5000; // 5–10s between falls
          }
        }
      }
      lastT = t;

      // erase the net where the portrait sits
      if (holeGrad) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = holeGrad;
        ctx.fillRect(hole.x - hole.r1, hole.y - hole.r1, hole.r1 * 2, hole.r1 * 2);
        ctx.globalCompositeOperation = "source-over";
      }
    };

    build();

    if (reduce) {
      step(0, false); // static texture, no motion, no listeners
      return;
    }

    const onMove = (e: PointerEvent) => {
      cursor.x = e.clientX;
      cursor.y = e.clientY;
    };
    const onLeave = () => {
      cursor.x = -1e4;
      cursor.y = -1e4;
    };
    const onResize = () => build();
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      waves.push({ x: e.clientX, y: e.clientY, t0: performance.now() });
      if (waves.length > 6) waves.shift();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);

    const frame = (t: number) => {
      step(t, true);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="bg-net" aria-hidden="true" />;
}
