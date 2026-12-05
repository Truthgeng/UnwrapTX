// A small flat Christmas tree in the site's palette: Coingecko greens, prize
// yellow star, red and yellow baubles that twinkle slowly.
export default function Tree({ size = 48, className = "", delay = 0 }: { size?: number; className?: string; delay?: number }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 48 60" aria-hidden className={`tree ${className}`} style={{ ["--d" as any]: `${delay}s` }}>
      <rect x="21" y="49" width="6" height="8" rx="1.5" fill="#8a5a2b" />
      <path d="M24 6 L41 30 H33 L44 47 H4 L15 30 H7 Z" fill="#19412D" />
      <path d="M24 6 L41 30 H33 L37 36 H11 L15 30 H7 Z" fill="#2f7d12" />
      <path d="M24 6 L36 23 H12 Z" fill="#4BCC00" />
      <path d="M12 39 Q24 44 37 36" stroke="#FAD84B" strokeWidth="1.4" fill="none" opacity="0.8" />
      <path d="M15 27 Q24 31 32 25" stroke="#FAD84B" strokeWidth="1.2" fill="none" opacity="0.7" />
      <circle className="bauble" cx="17" cy="38" r="2.2" fill="#FF3A33" />
      <circle className="bauble b2" cx="30" cy="40" r="2.2" fill="#FAD84B" />
      <circle className="bauble b3" cx="24" cy="27" r="2" fill="#FF3A33" />
      <circle className="bauble b2" cx="20" cy="44" r="1.8" fill="#ffffff" />
      <path className="star" d="M24 0.5 l1.9 4 4.3.5-3.2 2.9.9 4.3L24 10l-3.9 2.2.9-4.3L17.8 5l4.3-.5Z" fill="#FAD84B" />
    </svg>
  );
}
