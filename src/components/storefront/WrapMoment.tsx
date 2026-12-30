"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";

type Props = { bag: string; pouch: string; frame: RefObject<HTMLElement | null>; onDone: () => void };

/**
 * The bag goes into its pouch, and the pouch flies to the cart icon.
 * It plays over the photo when the photo is on screen, and in the middle of the screen when it is not.
 * The cart icon is found by `data-cart-icon`.
 */
export function WrapMoment({ bag, pouch, frame, onDone }: Props) {
  const [step, setStep] = useState(0);
  const [place] = useState(() => {
    const r = frame.current?.getBoundingClientRect();
    const seen = !!r && r.top > -r.height * 0.3 && r.bottom < window.innerHeight + r.height * 0.4;
    if (r && seen) {
      const w = r.width * 0.72;
      return { over: true, left: r.left + (r.width - w) / 2, top: r.top + r.height * 0.08, width: w, height: r.height * 0.84 };
    }
    const w = Math.min(window.innerWidth * 0.64, 270);
    return { over: false, left: (window.innerWidth - w) / 2, top: (window.innerHeight - w * 1.25) / 2, width: w, height: w * 1.25 };
  });
  const [fly, setFly] = useState("scale(.6)");
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const cart = document.querySelector("[data-cart-icon]")?.getBoundingClientRect();
    const timers = [
      setTimeout(() => setStep(1), 60),
      setTimeout(() => {
        if (cart) setFly(`translate(${cart.left + cart.width / 2 - (place.left + place.width / 2)}px, ${cart.top + cart.height / 2 - (place.top + place.height / 2)}px) scale(.12)`);
        setStep(2);
      }, 1900),
      setTimeout(() => done.current(), 3150),
    ];
    return () => timers.forEach(clearTimeout);
  }, [place]);

  const { over, ...box } = place;
  return createPortal(
    <div className="sv-wrap" data-step={step} aria-hidden style={{ "--fly": fly } as CSSProperties}>
      {!over && <div className="sv-wrap-cover" style={{ opacity: step === 1 ? 1 : step === 2 ? 0.6 : 0 }} />}
      <div className="sv-wrap-box" style={box}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bag} alt="" className="sv-wrap-bag" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pouch} alt="" className="sv-wrap-pouch" />
      </div>
    </div>,
    document.body,
  );
}
