// A plain, geometric wrapped box. `open` lifts the lid and loosens the ribbon.
// Ribbon colours: Coingecko red for Christmas, the prize yellow for birthdays,
// the Solana gradient for New Year, Coingecko green otherwise.
export default function GiftBox({ open = false, theme = "christmas", size = 220 }: { open?: boolean; theme?: string; size?: number }) {
  const ribbon = theme === "christmas" ? "#ff3a33" : theme === "birthday" ? "#fad84b" : theme === "newyear" ? "url(#sol)" : "#4bcc00";
  return (
    <svg width={size} height={size} viewBox="0 0 220 220" aria-hidden className="mx-auto block overflow-visible">
      <defs>
        <linearGradient id="sol" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ca9ff5" />
          <stop offset="1" stopColor="#55e9ab" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="rgba(166,239,95,0.75)" />
          <stop offset="1" stopColor="rgba(166,239,95,0)" />
        </radialGradient>
      </defs>
      <circle cx="110" cy="96" r={open ? 96 : 0} fill="url(#glow)" style={{ transition: "r 0.9s ease" }} />
      <ellipse cx="110" cy="204" rx="74" ry="7" fill="rgba(2,8,23,0.08)" />
      <g>
        <rect x="40" y="96" width="140" height="100" rx="14" fill="#ffffff" stroke="#020817" strokeWidth="2" />
        <rect x="102" y="97" width="16" height="98" fill={ribbon} opacity={open ? 0.35 : 1} style={{ transition: "opacity 0.6s" }} />
      </g>
      <g
        style={{
          transformOrigin: "40px 96px",
          transform: open ? "translate(-6px,-46px) rotate(-16deg)" : "none",
          transition: "transform 0.9s cubic-bezier(0.2,0.8,0.2,1)",
        }}
      >
        <rect x="32" y="70" width="156" height="30" rx="10" fill="#ffffff" stroke="#020817" strokeWidth="2" />
        <rect x="102" y="71" width="16" height="28" fill={ribbon} opacity={open ? 0.4 : 1} />
        <g opacity={open ? 0 : 1} style={{ transition: "opacity 0.5s" }} stroke={ribbon} strokeWidth="6" fill="none" strokeLinecap="round">
          <path d="M110 70c-14-22-38-26-38-10s24 14 38 10Z" />
          <path d="M110 70c14-22 38-26 38-10s-24 14-38 10Z" />
        </g>
      </g>
    </svg>
  );
}
