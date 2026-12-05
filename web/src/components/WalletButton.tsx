"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { shortAddr } from "@/lib/format";

export default function WalletButton({ compact = false, label = "Connect wallet" }: { compact?: boolean; label?: string }) {
  const { publicKey, disconnect, connecting } = useWallet();
  const { setVisible } = useWalletModal();
  if (publicKey) {
    return (
      <button className={`btn btn-ghost ${compact ? "!px-3 !py-2 text-sm" : ""}`} onClick={() => disconnect()} title="Disconnect">
        <span className="h-2 w-2 rounded-full bg-[var(--color-up)]" />
        {shortAddr(publicKey.toBase58())}
      </button>
    );
  }
  return (
    <button className={`btn btn-ghost ${compact ? "hidden !px-3 !py-2 text-sm sm:inline-flex" : ""}`} onClick={() => setVisible(true)}>
      {connecting ? "Connecting…" : label}
    </button>
  );
}
