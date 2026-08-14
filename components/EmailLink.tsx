"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const ADDRESS = "vladovsienko1999@gmail.com";

/* Click (or the E key anywhere on the page) copies the address and confirms;
   the mailto href stays live for modifier clicks, context menus and long-press. */
export default function EmailLink() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const copy = useCallback(() => {
    if (!navigator.clipboard) return false;
    navigator.clipboard.writeText(ADDRESS).then(() => {
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    });
    return true;
  }, []);

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return; // fall through to mailto
    if (copy()) e.preventDefault();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "e" && e.key !== "E") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      copy();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [copy]);

  return (
    <>
      <a
        className="link"
        href={`mailto:${ADDRESS}`}
        onClick={onClick}
        title="Click or press E to copy"
      >
        {ADDRESS}
      </a>
      <span className="copy-note" aria-live="polite">
        {copied ? "copied" : ""}
      </span>
    </>
  );
}
