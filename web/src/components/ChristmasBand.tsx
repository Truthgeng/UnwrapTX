"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Countdown from "./Countdown";

// A night-time Christmas band. The photo's black sky is matched by a pure
// black panel, and its left edge fades into the panel so it reads as one scene.
export default function ChristmasBand() {
  const [to, setTo] = useState<number | null>(null);
  useEffect(() => {
    const now = new Date();
    let xmas = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
    if (xmas.getTime() < now.getTime() - 24 * 3600 * 1000) xmas = new Date(now.getFullYear() + 1, 11, 25);
    setTo(Math.floor(xmas.getTime() / 1000));
  }, []);

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-20 md:px-6">
      <div className="relative overflow-hidden rounded-[28px] bg-black text-white">
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-full bg-cover bg-[center_top] opacity-40 sm:w-[62%] sm:opacity-100"
          style={{
            backgroundImage: "url(/xmas-tree.webp)",
            maskImage: "linear-gradient(to right, transparent 0%, #000 38%, #000 100%)",
            WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 38%, #000 100%)",
          }}
        />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_20%,rgba(250,216,75,0.18),transparent_70%)]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent sm:via-black/40" />
        <div className="relative max-w-xl px-6 py-14 md:px-12 md:py-20">
          <span className="chip mono !border-white/15 !bg-white/10 !text-[#FAD84B]">Christmas 2026</span>
          <h2 className="mt-4 text-3xl font-black leading-[1.02] tracking-[-0.03em] md:text-5xl">Wrap it now. It opens on Christmas morning.</h2>
          <p className="mt-4 max-w-md text-white/70">
            Send the gift today and it stays wrapped on Solana until 25 December, 00:00 their time. They wake up to it.
          </p>
          {to && (
            <div className="mt-7">
              <p className="mono mb-2 text-xs text-white/50">Christmas morning in</p>
              <Countdown dark align="start" to={to} />
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/send" className="btn btn-gecko">Send a Christmas gift</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
