"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "@/lib/format";

export default function Countdown({ to, onDone, dark = false, align = "center" }: { to: number; onDone?: () => void; dark?: boolean; align?: "center" | "start" }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  const left = to - now;
  useEffect(() => {
    if (left <= 0) onDone?.();
  }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const { d, h, m, s } = countdownParts(left);
  const cells = [
    ["days", d],
    ["hours", h],
    ["min", m],
    ["sec", s],
  ] as const;
  return (
    <div className={`flex gap-2 sm:gap-3 ${align === "start" ? "justify-start" : "justify-center"}`} aria-live="polite">
      {cells.map(([label, v]) => (
        <div key={label} className={`w-[68px] rounded-2xl px-2 py-3 text-center sm:w-[78px] ${dark ? "border border-white/12 bg-white/[0.06]" : "glass"}`}>
          <div className="mono text-2xl font-semibold tabular-nums sm:text-3xl">{String(v).padStart(2, "0")}</div>
          <div className={`mono text-[11px] ${dark ? "text-white/55" : "text-[var(--color-mute)]"}`}>{label}</div>
        </div>
      ))}
    </div>
  );
}
