"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { dateLabel, money } from "@/lib/format";
import { loadSent, type SentGift } from "@/lib/link";
import { packByKey, themeByKey } from "@/lib/packs";

type ChainGift = { gift: string; status: string; unlockTs: number; createdTs: number; usdAtSend: number };

export default function MyGifts() {
  const [sent, setSent] = useState<SentGift[]>([]);
  const [chain, setChain] = useState<Record<string, ChainGift>>({});
  const { publicKey } = useWallet();
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => setSent(loadSent()), []);
  useEffect(() => {
    if (!publicKey) return;
    fetch(`/api/gifts?sender=${publicKey.toBase58()}`)
      .then((r) => r.json())
      .then((j) => setChain(Object.fromEntries((j.gifts ?? []).map((g: ChainGift) => [g.gift, g]))))
      .catch(() => {});
  }, [publicKey]);

  const now = Math.floor(Date.now() / 1000);
  const onChainOnly = Object.values(chain).filter((g) => !sent.some((s) => s.gift === g.gift));

  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-28 md:px-6 md:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">My gifts</h1>
          <p className="mt-1 text-sm text-[var(--color-mute)]">Gifts sent from this browser, with their links. Status comes from the escrow program on devnet.</p>
        </div>
        <Link href="/send" className="btn btn-gecko">Wrap another</Link>
      </div>

      {sent.length === 0 && onChainOnly.length === 0 && (
        <div className="glass mt-8 p-10 text-center text-[var(--color-mute)]">No gifts yet. Your first one takes about a minute.</div>
      )}

      <div className="mt-8 space-y-3">
        {sent.map((s) => {
          const c = chain[s.gift];
          const status = c?.status ?? (s.unlockTs > now ? "locked" : "open");
          const asset = s.details.a.startsWith("pack:") ? packByKey(s.details.a.slice(5))?.name : "Solana token";
          return (
            <div key={s.gift} className="glass flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="font-semibold">
                  {asset} · {money(s.details.v, s.details.c)}
                </div>
                <div className="text-sm text-[var(--color-mute)]">
                  {themeByKey(s.details.t).label} · sent {dateLabel(s.createdAt)} ·{" "}
                  {status === "claimed" ? "claimed" : s.unlockTs > now ? `opens ${dateLabel(s.unlockTs)}` : "open, not claimed yet"}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn btn-ghost !py-2 text-sm"
                  onClick={() => {
                    navigator.clipboard.writeText(s.link);
                    setCopied(s.gift);
                    setTimeout(() => setCopied(null), 1500);
                  }}
                >
                  {copied === s.gift ? "Copied" : "Copy link"}
                </button>
                <a className="btn btn-ghost !py-2 text-sm" href={s.link} target="_blank" rel="noreferrer">Open</a>
              </div>
            </div>
          );
        })}
        {onChainOnly.map((g) => (
          <div key={g.gift} className="glass p-5 text-sm text-[var(--color-mute)]">
            Gift worth ${g.usdAtSend.toFixed(2)} sent {dateLabel(g.createdTs)} from another browser · {g.status}. Its link is only on the device that sent it.
          </div>
        ))}
      </div>
    </div>
  );
}
