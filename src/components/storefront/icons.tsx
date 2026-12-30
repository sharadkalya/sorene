type P = { size?: number; className?: string; width?: number };

const Line = ({ d, size = 22, className, width = 1.4, box = 24 }: P & { d: string; box?: number }) => (
  <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d={d} />
  </svg>
);

export const Drawing = ({ d }: { d: string }) => <Line d={d} box={32} size={34} width={1.2} className="-ml-[3px] mb-3 block" />;
export const CloseIcon = (p: P) => <Line {...p} d="M5 5l14 14M19 5L5 19" />;
export const MenuIcon = (p: P) => <Line {...p} d="M3 8h18M3 16h12" />;
export const CartIcon = (p: P) => <Line {...p} d="M5.4 8.4h13.2l1 12.2H4.4zM8.7 11V7.2a3.3 3.3 0 0 1 6.6 0V11" />;
export const ChevronIcon = (p: P) => <Line {...p} d="M9 5l7 7-7 7" />;
export const VanIcon = () => <Line width={1.3} d="M3 6.5h11v10H3zM14 10h4l3 3.4v3.1h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />;
export const ReturnIcon = () => <Line width={1.3} d="M4 9h11a5 5 0 0 1 0 10H8M4 9l4-4M4 9l4 4" />;
export const PouchIcon = () => <Line width={1.3} d="M8 4c2 1 6 1 8 0l-2 4.5c4 2.5 5 6 5 11.5H5c0-5.5 1-9 5-11.5zM9.5 8.5h5" />;

export const HeartIcon = ({ on, size = 22, width = 1.4, plain }: P & { on?: boolean; plain?: boolean }) => (
  <Line size={size} width={width} className={plain ? undefined : on ? "sv-heart sv-heart-on" : "sv-heart"} d="M12 20.3S4.2 15.6 4.2 9.8A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7.8 2.8C19.8 15.6 12 20.3 12 20.3z" />
);

/** White edge under a dark line, so the arrow shows on any photo. */
export const PhotoArrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {[["#fff", 4.5], ["currentColor", 1.6]].map(([c, w]) => (
      <path key={c} d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} stroke={c as string} strokeWidth={w as number} />
    ))}
  </svg>
);
