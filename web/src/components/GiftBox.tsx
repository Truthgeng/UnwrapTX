// A plain, geometric wrapped box. `open` lifts the lid and loosens the ribbon.
export default function GiftBox({ open = false, theme = "christmas", size = 220 }: { open?: boolean; theme?: string; size?: number }) {
  const ribbon = theme === "christmas" ? "#d4405a" : theme === "birthday" ? "#e9b949" : theme === "newyear" ? "#c9c3b6" : "#d4405a";
  return (
    <svg width={size} height={size} viewBox="0 0 220 220" aria-hidden className="mx-auto block overflow-visible">
      <defs>
        <linearGradient id="box" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="1" stopColor="rgba(255,255,255,0.03)" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="rgba(246,217,139,0.55)" />
          <stop offset="1" stopColor="rgba(246,217,139,0)" />
        </radialGradient>
      </defs>
      <circle cx="110" cy="96" r={open ? 92 : 0} fill="url(#glow)" style={{ transition: "r 0.9s ease" }} />
      <g>
        <rect x="40" y="96" width="140" height="100" rx="14" fill="url(#box)" stroke="rgba(255,255,255,0.22)" />
        <rect x="102" y="96" width="16" height="100" fill={ribbon} opacity={open ? 0.35 : 0.9} style={{ transition: "opacity 0.6s" }} />
      </g>
      <g
        style={{
          transformOrigin: "40px 96px",
          transform: open ? "translate(-6px,-46px) rotate(-16deg)" : "none",
          transition: "transform 0.9s cubic-bezier(0.2,0.8,0.2,1)",
        }}
      >
        <rect x="32" y="70" width="156" height="30" rx="10" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.25)" />
        <rect x="102" y="70" width="16" height="30" fill={ribbon} opacity={open ? 0.4 : 0.95} />
        <g opacity={open ? 0 : 1} style={{ transition: "opacity 0.5s" }} stroke={ribbon} strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M110 70c-14-22-38-26-38-10s24 14 38 10Z" />
          <path d="M110 70c14-22 38-26 38-10s-24 14-38 10Z" />
        </g>
      </g>
    </svg>
  );
}
