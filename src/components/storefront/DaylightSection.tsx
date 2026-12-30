"use client";

import { useState } from "react";

const LIGHT = [
  { t: 0, wall: [240, 241, 240], sun: [255, 255, 255], glow: 0.9, b: 1.04, s: 0.92 },
  { t: 45, wall: [243, 238, 230], sun: [255, 251, 238], glow: 1, b: 1.06, s: 1.04 },
  { t: 75, wall: [240, 226, 212], sun: [255, 241, 216], glow: 0.95, b: 1, s: 1.12 },
  { t: 100, wall: [201, 200, 207], sun: [236, 220, 208], glow: 0.5, b: 0.86, s: 0.9 },
];
const mix = (a: number, b: number, f: number) => a + (b - a) * f;

/** Shows only when the bag has a photo with a transparent background. */
export function DaylightSection({ image, name, words }: { image: string; name: string; words: string[] }) {
  const [t, setT] = useState(30);
  let i = 0;
  while (i < LIGHT.length - 2 && t > LIGHT[i + 1].t) i++;
  const a = LIGHT[i];
  const b = LIGHT[i + 1];
  const f = (t - a.t) / (b.t - a.t);
  const x = t / 100;
  const color = (k: "wall" | "sun") => `rgb(${a[k].map((v, j) => Math.round(mix(v, b[k][j], f))).join(" ")})`;
  const word = words[Math.min(words.length - 1, t < 28 ? 0 : t < 60 ? 1 : t < 86 ? 2 : 3)] || "";

  return (
    <section className="relative h-[720px] overflow-hidden md:h-[764px]" style={{ background: color("wall") }}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[26%]" style={{ background: "linear-gradient(180deg, rgb(54 35 26 / .07), rgb(255 255 255 / .22))" }} />
      <div
        aria-hidden
        className="absolute top-[8%] left-1/2 grid h-[440px] w-[300px] grid-cols-2 grid-rows-3 gap-4 blur-[9px] md:h-[560px] md:w-[520px]"
        style={{ opacity: mix(a.glow, b.glow, f), transform: `translateX(${mix(-105, 5, x)}%) skewY(${mix(16, -20, x)}deg) scaleY(${mix(0.92, 1.12, x)})` }}
      >
        {[0, 1, 2, 3, 4, 5].map((k) => <i key={k} style={{ background: color("sun") }} />)}
      </div>
      <h2 key={word} className="sv-serif sv-rise absolute inset-x-0 top-[34px] px-4 text-center text-3xl md:top-10 md:text-5xl">{word}</h2>
      <div className="absolute bottom-[190px] left-1/2 w-[236px] -translate-x-1/2 md:bottom-[176px] md:w-[300px]">
        <div aria-hidden className="absolute inset-x-[8%] -bottom-3.5 h-[30px] rounded-full blur-[15px]" style={{ background: "rgb(54 35 26 / .5)", transform: `translateX(${mix(34, -44, x)}px) scaleX(${mix(1.05, 1.22, x)})` }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={name} loading="lazy" className="relative block w-full" style={{ filter: `brightness(${mix(a.b, b.b, f)}) saturate(${mix(a.s, b.s, f)})` }} />
      </div>
      <div className="absolute bottom-[26px] left-1/2 w-[310px] -translate-x-1/2 md:w-[460px]">
        <input type="range" min={0} max={100} value={t} onChange={(e) => setT(+e.target.value)} aria-label="Time of day" aria-valuetext={word} className="sv-range" />
        <div className="-mt-1 flex justify-between"><span>Morning</span><span>Evening</span></div>
      </div>
    </section>
  );
}
