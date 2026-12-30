"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

const LENGTHS = [74, 96, 66, 104, 82, 98, 70, 90];

type Cord = { key: string; name: string; hex: string };
type Props = { cords: Cord[]; picked: string; onPick: (key: string) => void };

/** Pull a cord down with the mouse, or tap it. The list comes from the colours on the bags themselves. */
export function CordFilter({ cords, picked, onPick }: Props) {
  const [held, setHeld] = useState("");
  const [pull, setPull] = useState(0);
  const start = useRef(0);
  const pulled = useRef(false);

  const down = (key: string) => (e: PointerEvent<HTMLButtonElement>) => {
    pulled.current = false;
    if (e.pointerType !== "mouse") return;
    start.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(key);
    setPull(0);
  };
  const move = (key: string) => (e: PointerEvent) => held === key && setPull(Math.max(0, Math.min(56, e.clientY - start.current)));
  const up = (key: string) => () => {
    if (held !== key) return;
    if (pull > 12) {
      pulled.current = true;
      onPick(key);
    }
    setHeld("");
    setPull(0);
  };

  return (
    <div role="group" aria-label="Filter by colour" className={`sv-cords ${cords.length > 9 ? "sv-cords-many" : ""}`}>
      {cords.map((c, i) => {
        const on = picked === c.key;
        return (
          <button
            key={c.key}
            type="button"
            aria-pressed={on}
            aria-label={`Show ${c.name.toLowerCase()} bags`}
            className={`sv-cord ${held === c.key ? "sv-cord-held" : ""} ${picked && !on ? "sv-cord-dim" : ""}`}
            style={{ "--cord": c.hex } as CSSProperties}
            onClick={() => (pulled.current ? (pulled.current = false) : onPick(c.key))}
            onPointerDown={down(c.key)}
            onPointerMove={move(c.key)}
            onPointerUp={up(c.key)}
            onPointerCancel={up(c.key)}
          >
            <span className="sv-rope" style={{ height: LENGTHS[i % LENGTHS.length] + (held === c.key ? pull : 0) + (on ? 26 : 0) }} />
            <span className="sv-bead" />
            <span className="sv-cord-name">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}
