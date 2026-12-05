"use client";

import { useEffect, useState } from "react";
import { money, tokenAmount } from "@/lib/format";

type Q = { available: boolean; out?: number; symbol?: string; mint?: string; solIn?: number; source?: string };

// A read-only preview of the mainnet path: the same amount, swapped for the
// real asset through Jupiter. Nothing is bought; it only shows the live quote.
export default function MainnetQuote({ asset, currency, amount, compact = false }: { asset: string; currency: string; amount: number; compact?: boolean }) {
  const [q, setQ] = useState<Q | null>(null);
  useEffect(() => {
    if (!(amount > 0)) return setQ(null);
    const t = setTimeout(() => {
      fetch(`/api/mainnet-quote?asset=${encodeURIComponent(asset)}&currency=${currency}&amount=${amount}`)
        .then((r) => r.json())
        .then(setQ)
        .catch(() => setQ(null));
    }, 400);
    return () => clearTimeout(t);
  }, [asset, currency, amount]);

  if (!q?.available || q.out == null) return null;
  const what = `${tokenAmount(q.out)} ${q.symbol}`;
  if (compact) return <span>{what} (live Jupiter quote)</span>;
  return (
    <div className="mt-4 rounded-2xl border border-[var(--color-line)] bg-white/70 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip chip-sol mono !py-0.5 text-[11px]">Mainnet preview</span>
        <span>
          On mainnet, {money(amount, currency)} would buy <b>{what}</b>
          {q.source === "jupiter" && <> (real {q.symbol} on Solana)</>}.
        </span>
      </div>
      <p className="mt-1 text-xs text-[var(--color-dim)]">
        {q.source === "jupiter" ? (
          <>
            Live quote by{" "}
            <a className="underline underline-offset-2" href="https://jup.ag" target="_blank" rel="noreferrer">Jupiter</a>
            {" "}for {tokenAmount(q.solIn!)} SOL. Nothing is swapped here: this demo runs on devnet.
          </>
        ) : (
          <>Nothing is bought here: this demo runs on devnet.</>
        )}
      </p>
    </div>
  );
}
