"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { DemoWalletName } from "@/lib/demo-wallet";

/** One tap to use the built-in demo wallet instead of installing one. */
export function useDemoWallet() {
  const { select, connect, wallet, connected, connecting } = useWallet();
  const [want, setWant] = useState(false);
  const isDemo = wallet?.adapter.name === DemoWalletName;

  useEffect(() => {
    if (want && isDemo && !connected && !connecting) connect().catch(() => {});
    if (connected) setWant(false);
  }, [want, isDemo, connected, connecting, connect]);

  return { isDemo: isDemo && connected, start: () => { select(DemoWalletName); setWant(true); } };
}

export default function DemoWalletButton({ label = "Try with a demo wallet", className = "btn btn-ghost" }: { label?: string; className?: string }) {
  const { start } = useDemoWallet();
  const { connected } = useWallet();
  if (connected) return null;
  return (
    <button type="button" className={className} onClick={start}>
      {label}
    </button>
  );
}
