"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import Logo from "./Logo";

const WalletButton = dynamic(() => import("./WalletButton"), { ssr: false });

export default function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="mx-auto mt-3 flex max-w-[1240px] flex-nowrap items-center justify-between gap-3 px-4 md:px-6">
        <div className="glass flex w-full flex-nowrap items-center justify-between gap-3 !rounded-full px-3 py-2 md:px-4">
          <Link href="/" className="flex flex-none items-center gap-2 whitespace-nowrap font-semibold tracking-tight">
            <Logo />
            <span>Unwrap</span>
          </Link>
          <nav className="flex flex-nowrap items-center gap-1 md:gap-2">
            <span className="chip hidden !border-[rgba(233,185,73,0.35)] !text-[var(--color-gold-2)] lg:inline-flex">Devnet demo</span>
            <Link href="/gifts" className="hidden whitespace-nowrap rounded-full px-3 py-2 text-sm text-[var(--color-mute)] hover:text-white sm:inline">
              My gifts
            </Link>
            <Link href="/send" className="btn btn-gold !px-4 !py-2 text-sm">
              Send a gift
            </Link>
            <WalletButton compact />
          </nav>
        </div>
      </div>
    </header>
  );
}
