"use client";

import { useEffect, useRef } from "react";

/* Custom cursor — accent dot that opens into a ring over interactive
   elements, which in turn lean toward it (magnetic). Fine pointers only;
   reduced motion keeps the native cursor. */

export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!matchMedia("(pointer: fine)").matches) return;

    document.documentElement.classList.add("cursor-on");

    let x = -100, y = -100, cx = -100, cy = -100;
    let raf = 0;
    let seen = false;
    let hoverEl: HTMLElement | null = null;

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!seen) {
        cx = x; cy = y;
        seen = true;
        el.style.opacity = "1";
      }
      if (hoverEl) {
        const r = hoverEl.getBoundingClientRect();
        const mx = (x - (r.left + r.width / 2)) * 0.28;
        const my = (y - (r.top + r.height / 2)) * 0.28;
        hoverEl.style.transform = `translate(${mx.toFixed(1)}px, ${my.toFixed(1)}px)`;
      }
    };
    const over = (e: PointerEvent) => {
      const t = (e.target as Element).closest?.("a, button, [data-magnetic]");
      if (t instanceof HTMLElement) {
        hoverEl = t;
        el.classList.add("is-hover");
      }
    };
    const out = (e: PointerEvent) => {
      const t = (e.target as Element).closest?.("a, button, [data-magnetic]");
      if (t instanceof HTMLElement && hoverEl === t) {
        hoverEl.style.transform = "";
        hoverEl = null;
        el.classList.remove("is-hover");
      }
    };
    const frame = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.documentElement.classList.remove("cursor-on");
    };
  }, []);

  return (
    <div ref={ref} className="cursor" aria-hidden="true">
      <span className="cursor-dot" />
      <span className="cursor-ring" />
    </div>
  );
}
