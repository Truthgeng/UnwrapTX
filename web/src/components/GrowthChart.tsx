"use client";

import { useMemo, useState } from "react";
import { money } from "@/lib/format";

// Value of the gift over time, in the recipient's currency.
export default function GrowthChart({ series, currency, sentTs }: { series: [number, number][]; currency: string; sentTs: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, pad = { l: 8, r: 8, t: 16, b: 26 };

  const geo = useMemo(() => {
    if (series.length < 2) return null;
    const t0 = series[0][0], t1 = series[series.length - 1][0];
    const vals = series.map((p) => p[1]);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const span = hi - lo || hi * 0.02 || 1;
    const X = (t: number) => pad.l + ((t - t0) / (t1 - t0 || 1)) * (W - pad.l - pad.r);
    const Y = (v: number) => pad.t + (1 - (v - (lo - span * 0.15)) / (span * 1.3)) * (H - pad.t - pad.b);
    const d = series.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(" ");
    const area = `${d} L${X(t1).toFixed(1)} ${H - pad.b} L${X(t0).toFixed(1)} ${H - pad.b} Z`;
    const up = series[series.length - 1][1] >= series[0][1];
    return { X, Y, d, area, up, t0, t1 };
  }, [series]);

  if (!geo) return <p className="text-sm text-[var(--color-mute)]">Not enough price history yet. Check back tomorrow.</p>;
  const color = geo.up ? "var(--color-up)" : "var(--color-down)";
  const hp = hover != null ? series[hover] : null;
  const day = (t: number) => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Value of the gift since it was sent"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          series.forEach((p, i) => { if (Math.abs(geo.X(p[0]) - x) < Math.abs(geo.X(series[best][0]) - x)) best = i; });
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id="gc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={geo.area} fill="url(#gc)" />
        <path d={geo.d} fill="none" stroke={color} strokeWidth="2" pathLength={1} className="draw" />
        {sentTs >= geo.t0 && (
          <g>
            <line x1={geo.X(sentTs)} x2={geo.X(sentTs)} y1={pad.t} y2={H - pad.b} stroke="rgba(2,8,23,0.25)" strokeDasharray="3 4" />
          </g>
        )}
        <text x={pad.l} y={H - 6} fill="#64748b" fontSize="11" fontFamily="JetBrains Mono, monospace">{day(geo.t0)}</text>
        <text x={W - pad.r} y={H - 6} fill="#64748b" fontSize="11" textAnchor="end" fontFamily="JetBrains Mono, monospace">{day(geo.t1)}</text>
        {hp && (
          <g>
            <line x1={geo.X(hp[0])} x2={geo.X(hp[0])} y1={pad.t} y2={H - pad.b} stroke="rgba(2,8,23,0.3)" />
            <circle cx={geo.X(hp[0])} cy={geo.Y(hp[1])} r="4" fill={color} />
          </g>
        )}
      </svg>
      {hp && (
        <div className="mono pointer-events-none absolute right-2 top-0 rounded-lg bg-[var(--color-sol-night)] px-2 py-1 text-xs text-white">
          {day(hp[0])}: <b>{money(hp[1], currency)}</b>
        </div>
      )}
    </div>
  );
}
