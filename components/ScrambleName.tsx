"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "ABCDEFHKLMNORSTUVXZ*#/+-";
const DUR = 700; // ms to fully resolve

/* The name resolves out of glyph noise on load and re-scrambles once per
   hover. SSR renders the real text, so crawlers and no-JS see the name;
   reduced motion never scrambles. */
export default function ScrambleName() {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h1 = ref.current;
    if (!h1) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const spans = Array.from(h1.querySelectorAll<HTMLElement>("span"));
    const finals = spans.map((s) => s.textContent ?? "");
    let raf = 0;
    let busy = false;

    const run = () => {
      if (busy) return;
      busy = true;
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / DUR);
        spans.forEach((s, i) => {
          const txt = finals[i];
          const locked = Math.floor(k * txt.length); // resolves left to right
          s.textContent =
            txt.slice(0, locked) +
            txt
              .slice(locked)
              .replace(/./g, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]);
        });
        if (k < 1) raf = requestAnimationFrame(tick);
        else busy = false;
      };
      raf = requestAnimationFrame(tick);
    };

    run();
    h1.addEventListener("pointerenter", run);
    return () => {
      cancelAnimationFrame(raf);
      h1.removeEventListener("pointerenter", run);
      spans.forEach((s, i) => (s.textContent = finals[i]));
    };
  }, []);

  return (
    <h1 className="name" ref={ref}>
      <span>Vlad</span>
      <br />
      <span>Ovsiienko</span>
    </h1>
  );
}
