"use client";

import { useEffect } from "react";

let logged = false; // module-level: survives StrictMode double-mount

/* For the people who open devtools on a page like this. */
export default function Signature() {
  useEffect(() => {
    if (logged) return;
    logged = true;
    console.log(
      "%c VLAD OVSIIENKO %c\n\nYou read consoles. I build what's behind them.\nvladovsienko1999@gmail.com — press E to copy it.",
      "background:#ff5c1f;color:#0a0a0a;font-weight:700;padding:3px 8px;border-radius:2px;font-family:monospace;font-size:13px;",
      "color:#8a8580;font-family:monospace;font-size:12px;",
    );
  }, []);
  return null;
}
