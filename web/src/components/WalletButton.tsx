"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { shortAddr } from "@/lib/format";
import { explorerAddr } from "@/lib/chain";
import { DemoWalletName, topUpDemo } from "@/lib/demo-wallet";

// The wallet chip opens a small menu instead of disconnecting on tap, so the
// demo wallet (and how to switch away from it) is always easy to find.
export default function WalletButton({ compact = false, label = "Connect wallet" }: { compact?: boolean; label?: string }) {
  const { publicKey, disconnect, connecting, wallet } = useWallet();
  const { connection } = useConnection();
  const { setVisible } = useWalletModal();
  const [open, setOpen] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const demo = wallet?.adapter.name === DemoWalletName;

  useEffect(() => {
    if (!open || !publicKey) return;
    const load = () => connection.getBalance(publicKey).then((b) => setBalance(b / LAMPORTS_PER_SOL)).catch(() => setBalance(null));
    load();
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    window.addEventListener("unwrap:demo-funded", load);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("unwrap:demo-funded", load);
    };
  }, [open, publicKey, connection]);

  if (!publicKey) {
    return (
      <button className={`btn btn-ghost whitespace-nowrap ${compact ? "hidden !px-3 !py-2 text-sm sm:inline-flex" : ""}`} onClick={() => setVisible(true)}>
        {connecting ? "Connecting…" : label}
      </button>
    );
  }

  const addr = publicKey.toBase58();
  return (
    <div className="relative" ref={ref}>
      <button
        className={`btn btn-ghost whitespace-nowrap ${compact ? "!px-3 !py-2 text-sm" : ""}`}
        onClick={() => { setOpen((o) => !o); setNote(null); }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={demo ? "Demo wallet menu" : "Wallet menu"}
      >
        <span className="h-2 w-2 flex-none rounded-full bg-[var(--color-up)]" />
        {demo && <span className={`mono text-[11px] text-[var(--color-gecko-deep)] ${compact ? "hidden sm:inline" : ""}`}>DEMO</span>}
        <span className={compact ? "hidden sm:inline" : ""}>{shortAddr(addr)}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="flex-none opacity-60"><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
      </button>
      {open && (
        <div role="menu" className="glass absolute right-0 top-[calc(100%+8px)] z-50 w-[272px] !bg-white p-2 text-sm shadow-xl">
          <div className="px-3 pb-2 pt-2">
            <div className="flex items-center gap-2">
              {demo ? <span className="chip chip-gecko !py-0.5 text-xs">Demo wallet</span> : <span className="text-xs text-[var(--color-mute)]">{wallet?.adapter.name}</span>}
              <span className="text-xs text-[var(--color-dim)]">devnet</span>
            </div>
            <div className="mono mt-2 break-all text-xs">{addr}</div>
            <div className="mt-1 text-xs text-[var(--color-mute)]">{balance == null ? "Checking balance…" : `${balance.toFixed(3)} devnet SOL`}</div>
            {demo && <p className="mt-2 text-xs leading-relaxed text-[var(--color-dim)]">Lives in this browser only. For trying Unwrap, not for real money.</p>}
          </div>
          <div className="border-t border-[var(--color-line)] pt-1">
            <MenuItem onClick={() => { navigator.clipboard.writeText(addr); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? "Copied" : "Copy address"}</MenuItem>
            <Link role="menuitem" href="/gifts" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2 hover:bg-[#f4f2ef]">Your gifts</Link>
            {demo && (
              <MenuItem
                onClick={async () => {
                  setNote("Topping up…");
                  const r = await topUpDemo(publicKey);
                  setNote(r.error ? r.error : r.funded ? "Added 0.1 devnet SOL" : "You still have enough SOL to send");
                  window.dispatchEvent(new Event("unwrap:demo-funded"));
                }}
              >
                Top up demo SOL
              </MenuItem>
            )}
            <a role="menuitem" href={explorerAddr(addr)} target="_blank" rel="noreferrer" className="block rounded-xl px-3 py-2 hover:bg-[#f4f2ef]">View on Solana Explorer</a>
            <MenuItem onClick={async () => { setOpen(false); await disconnect(); setVisible(true); }}>{demo ? "Use my own wallet instead" : "Change wallet"}</MenuItem>
            <MenuItem onClick={() => { setOpen(false); disconnect(); }}>Disconnect</MenuItem>
            {note && <p className="px-3 pb-2 pt-1 text-xs text-[var(--color-mute)]">{note}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button role="menuitem" className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f2ef]" onClick={onClick}>
      {children}
    </button>
  );
}
