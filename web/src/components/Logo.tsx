// A ribbon knot: two loops and a tie, drawn as lines.
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className="flex-none">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="url(#lg)" />
      <path d="M16 15c-3.5-5-8-5-8-2s4.5 3 8 2Zm0 0c3.5-5 8-5 8-2s-4.5 3-8 2Z" stroke="#1a1406" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M16 15l-4 9M16 15l4 9" stroke="#1a1406" strokeWidth="1.8" strokeLinecap="round" />
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="32" y2="32">
          <stop stopColor="#f6d98b" />
          <stop offset="1" stopColor="#e9b949" />
        </linearGradient>
      </defs>
    </svg>
  );
}
