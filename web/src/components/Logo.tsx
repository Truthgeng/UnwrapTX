// Unwrap's own mark: a ribbon knot on an ink tile, the knot in Coingecko green.
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className="flex-none">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#020817" />
      <path d="M16 15c-3.5-5-8-5-8-2s4.5 3 8 2Zm0 0c3.5-5 8-5 8-2s-4.5 3-8 2Z" stroke="#4bcc00" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 15l-4 9M16 15l4 9" stroke="#4bcc00" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
