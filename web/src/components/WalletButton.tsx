"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { shortAddr } from "@/lib/format";
import { DemoWalletName } from "@/lib/demo-wallet";

export default function WalletButton({ compact = false, label = "Connect wallet" }: { compact?: boolean; label?: string }) {
  const { publicKey, disconnect, connecting, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  if (publicKey) {
    const demo = wallet?.adapter.name === DemoWalletName;
    return (
      <button className={`btn btn-ghost whitespace-nowrap ${compact ? "!px-3 !py-2 text-sm" : ""}`} onClick={() => disconnect()} title="Disconnect">
        <span className="h-2 w-2 flex-none rounded-full bg-[var(--color-up)]" />
        {demo && <span className={`mono text-[11px] text-[var(--color-gecko-deep)] ${compact ? "hidden sm:inline" : ""}`}>DEMO</span>}
        <span className={compact ? "hidden sm:inline" : ""}>{shortAddr(publicKey.toBase58())}</span>
        {compact && <span className="sr-only sm:hidden">Wallet connected</span>}
      </button>
    );
  }
  return (
    <button className={`btn btn-ghost whitespace-nowrap ${compact ? "hidden !px-3 !py-2 text-sm sm:inline-flex" : ""}`} onClick={() => setVisible(true)}>
      {connecting ? "Connecting…" : label}
    </button>
  );
}
