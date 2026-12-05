"use client";

import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import "@solana/wallet-adapter-react-ui/styles.css";
import { useMemo } from "react";
import { RPC_URL_PUBLIC } from "@/lib/chain";
import { DemoWalletAdapter } from "@/lib/demo-wallet";

// Phantom and other Wallet Standard wallets register themselves. The demo
// wallet is added so people can try Unwrap without installing anything.
export default function Providers({ children }: { children: React.ReactNode }) {
  const wallets = useMemo(() => [new DemoWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint={RPC_URL_PUBLIC} config={{ commitment: "confirmed" }}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
