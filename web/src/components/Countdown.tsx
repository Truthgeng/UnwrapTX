"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "@/lib/format";

export default function Countdown({ to, onDone }: { to: number; onDone?: () => void }) {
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
    <div className="flex justify-center gap-2 sm:gap-3" aria-live="polite">
      {cells.map(([label, v]) => (
        <div key={label} className="glass w-[68px] px-2 py-3 text-center sm:w-[78px]">
          <div className="text-2xl font-bold tabular-nums sm:text-3xl">{String(v).padStart(2, "0")}</div>
          <div className="text-[11px] text-[var(--color-mute)]">{label}</div>
        </div>
      ))}
    </div>
  );
}
