"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = { label: string; side: "left" | "right"; width?: number; onClose: () => void; children: ReactNode };

/** One panel for the menu, the filter and the hint. Escape closes it, and focus stays inside, then returns. */
export function Panel({ label, side, width, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const stops = () => [...(box?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled)") || [])];
    stops()[0]?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const all = stops();
      const first = all[0];
      const last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = scroll;
      document.removeEventListener("keydown", key);
      before?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="sv">
      <div className="sv-veil" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} className={`sv-panel sv-panel-${side}`} style={width ? ({ "--sv-panel": `${width}px` } as React.CSSProperties) : undefined}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
