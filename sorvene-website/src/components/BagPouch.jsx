import { useState } from "react";

export default function BagPouch({ bag }) {
  const available = bag.status === "available" && Boolean(bag.photo);
  const [open, setOpen] = useState(available);
  const fullName = `${bag.type}, ${bag.colour.toLowerCase()}`;

  return (
    <li className={`bag flex w-1/2 flex-col items-center gap-4 md:w-[260px] ${open ? "is-open" : ""} ${available ? "is-available" : ""}`}>
      <button
        type="button"
        aria-pressed={open}
        aria-label={bag.type}
        onClick={() => setOpen((v) => !v)}
        className={`bag-tap relative block aspect-[464/540] w-[84%] max-w-[210px] cursor-pointer ${available ? "overflow-hidden" : ""}`}
      >
        {available ? (
          <img src={bag.photo} alt="" className="bag-photo absolute bottom-0 left-0 aspect-[9/10] w-full object-contain" />
        ) : (
          <span
            aria-hidden="true"
            className="soon-card absolute top-[12%] left-1/2 h-[42%] w-[28%] border border-[#cfc5bc] bg-base-100 pt-[8%] text-center font-serif text-[21px] leading-none font-medium"
          >
            Soon
          </span>
        )}
        <img src={`/images/pouch-${bag.cord}.webp`} alt="" className="pouch absolute inset-0 size-full" />
      </button>
      <span className="text-center">
        <span role="status" className="block">{open ? fullName : bag.type}</span>
        {available && (
          <a href={bag.link} aria-label={`View ${fullName}`} className="mt-1.5 inline-block border-b border-current pb-0.5">
            View bag
          </a>
        )}
      </span>
    </li>
  );
}
