"use client";

import { useCallback, useEffect, useState } from "react";
import DataCredit from "@/components/DataCredit";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PublicKey, Transaction } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Countdown from "@/components/Countdown";
import GiftBox from "@/components/GiftBox";
import GrowthChart from "@/components/GrowthChart";
import ShareCard from "@/components/ShareCard";
import { explorerAddr, explorerTx } from "@/lib/chain";
import { dateLabel, money, pct, shortAddr, tokenAmount } from "@/lib/format";
import { loadSent, phantomBrowseUrl, readGiftHash, saveInbox, type GiftDetails } from "@/lib/link";
import DemoWalletButton from "@/components/DemoWalletButton";
import Tree from "@/components/Tree";
import { celebrate } from "@/lib/celebrate";
import { themeByKey } from "@/lib/packs";
import type { Keypair } from "@solana/web3.js";

type Story = {
  gift: string;
  status: "locked" | "claimed" | "returned";
  unlockTs: number;
  createdTs: number;
  settledTs: number;
  recipient: string | null;
  open: boolean;
  now: number;
  asset?: { ref: string; name: string; symbol: string; image: string | null };
  tokens?: number;
  currency?: string;
  valueNow?: number;
  valueAtSend?: number;
  change?: number;
  series?: [number, number][];
};

const seenKey = (g: string) => `unwrap.opened.${g}`;

export default function GiftPage() {
  const { gift } = useParams<{ gift: string }>();
  const [key, setKey] = useState<Keypair | null>(null);
  const [details, setDetails] = useState<GiftDetails | null>(null);
  const [ready, setReady] = useState(false);
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const h = readGiftHash(window.location.hash);
    setKey(h.key);
    setDetails(h.details);
    // Remember gifts opened here (not ones this browser sent) for the dashboard.
    if (h.key && h.details && !loadSent().some((x) => x.gift === gift)) saveInbox({ gift, link: window.location.href, details: h.details });
    try { setRevealed(localStorage.getItem(seenKey(gift)) === "1"); } catch {}
    setReady(true);
  }, [gift]);

  const load = useCallback(async (reveal: boolean) => {
    if (!details) return;
    setError(null);
    try {
      const qs = new URLSearchParams({ gift, asset: details.a, currency: details.c, reveal: reveal ? "1" : "0", sent: String(details.v) });
      const r = await fetch(`/api/gift/story?${qs}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not load the gift");
      setStory(j);
    } catch (e: any) {
      setError(e.message);
    }
  }, [gift, details]);

  useEffect(() => { if (ready) load(revealed); }, [ready, revealed, load]);

  async function unwrap() {
    setOpening(true);
    setTimeout(() => celebrate(document.getElementById("gift-box")), 380); // as the lid lifts
    await new Promise((r) => setTimeout(r, 950)); // let the lid lift
    try { localStorage.setItem(seenKey(gift), "1"); } catch {}
    setRevealed(true);
    setOpening(false);
  }

  const theme = themeByKey(details?.t || "christmas");

  if (ready && !details) {
    return (
      <Shell>
        <div className="glass p-8 text-center">
          <h1 className="text-2xl font-bold">This gift link is incomplete</h1>
          <p className="mt-2 text-[var(--color-mute)]">Ask the sender to share the full link again. The part after the # holds the key.</p>
        </div>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell>
        <div className="glass p-8 text-center">
          <h1 className="text-2xl font-bold">We could not open this gift</h1>
          <p className="mt-2 text-[var(--color-mute)]">{error}</p>
          <button className="btn btn-ghost mt-5" onClick={() => load(revealed)}>Try again</button>
        </div>
      </Shell>
    );
  }

  if (!story) {
    return (
      <Shell>
        <div className="glass grid place-items-center p-16">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-grid)] border-t-[var(--color-gecko)]" />
        </div>
      </Shell>
    );
  }

  // Locked: countdown, no contents.
  if (!story.open) {
    return (
      <Shell>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="glass flex flex-col items-center justify-center p-8 text-center md:p-10">
            <p className="mono text-sm text-[var(--color-mute)]">{theme.greeting}</p>
            <h1 className="mt-1 text-3xl font-black tracking-[-0.03em] md:text-4xl">{details!.f} sent you a gift</h1>
            <div className="mt-8 flex items-end justify-center gap-4">
              {details!.t === "christmas" && <Tree size={38} className="mb-2 hidden min-[420px]:block" />}
              <GiftBox theme={details!.t} size={210} />
              {details!.t === "christmas" && <Tree size={50} delay={1.1} className="mb-2 hidden min-[420px]:block" />}
            </div>
          </div>
          <div className="chain relative flex flex-col items-center justify-center overflow-hidden p-8 text-center md:p-10">
            {details!.t === "christmas" && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 bg-cover bg-[center_top] opacity-35"
                style={{ backgroundImage: "url(/xmas-tree.webp)", maskImage: "linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%)" }}
              />
            )}
            <span className="chip chip-sol mono relative !bg-white/10">Locked on Solana</span>
            <p className="relative mt-5 text-white/70">It opens</p>
            <p className="sol-text relative mt-1 text-2xl font-black tracking-tight md:text-3xl">
              {new Date(story.unlockTs * 1000).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
            </p>
            <div className="relative mt-6"><Countdown dark to={story.unlockTs} onDone={() => setTimeout(() => load(false), 1500)} /></div>
            <p className="relative mt-6 max-w-sm text-xs text-white/60">What&apos;s inside stays a surprise until then. An escrow program holds it; nobody can take it out early, not even the sender.</p>
          </div>
        </div>
      </Shell>
    );
  }

  // Open but not yet unwrapped.
  if (!revealed) {
    return (
      <Shell>
        <div className="glass p-8 text-center md:p-12">
          <p className="text-sm text-[var(--color-mute)]">{theme.greeting}</p>
          <h1 className="mt-1 text-3xl font-black tracking-[-0.03em] md:text-4xl">Your gift from {details!.f} is ready</h1>
          <div className="my-8 flex items-end justify-center gap-4 sm:gap-8">
            {details!.t === "christmas" && <Tree size={40} className="mb-2 hidden min-[420px]:block" />}
            <div id="gift-box"><GiftBox open={opening} theme={details!.t} size={230} /></div>
            {details!.t === "christmas" && <Tree size={54} delay={1.1} className="mb-2 hidden min-[420px]:block" />}
          </div>
          <button className="btn btn-gecko !px-8 !py-4 text-base" onClick={unwrap} disabled={opening}>
            {opening ? "Unwrapping…" : "Unwrap it"}
          </button>
        </div>
      </Shell>
    );
  }

  if (story.valueNow == null) {
    return (
      <Shell>
        <div className="glass grid place-items-center p-16">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-grid)] border-t-[var(--color-gecko)]" />
        </div>
      </Shell>
    );
  }

  const cur = story.currency!;
  const up = (story.change ?? 0) > -0.00005;
  const isToken = story.asset!.ref.startsWith("token:");

  return (
    <Shell>
      <div className="rise grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="glass p-6 md:p-8">
          <p className="text-sm text-[var(--color-mute)]">{theme.greeting} from {details!.f}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-black tracking-[-0.03em] md:text-3xl">{story.asset!.name}</h1>
            <span className="chip">{story.asset!.symbol}</span>
            {isToken && <span className="chip chip-risk">High risk</span>}
          </div>
          {details!.n && <blockquote className="mt-5 border-l-2 border-[var(--color-gecko)] pl-4 text-lg leading-relaxed">{details!.n}</blockquote>}

          <div className="mt-7 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-[var(--color-mute)]">Worth today</div>
              <div className="mono text-3xl font-semibold tabular-nums tracking-tight md:text-4xl">{money(story.valueNow, cur)}</div>
              <div className="mt-1 text-sm font-semibold" style={{ color: up ? "var(--color-up)" : "var(--color-down)" }}>
                {pct(story.change!)} since it was sent
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--color-mute)]">When {details!.f} sent it</div>
              <div className="mono text-2xl font-semibold tabular-nums text-[var(--color-mute)]">{money(story.valueAtSend!, cur)}</div>
              <div className="mt-1 text-sm text-[var(--color-mute)]">{dateLabel(story.createdTs)}</div>
            </div>
          </div>

          <div className="mt-6">
            <GrowthChart series={story.series!} currency={cur} sentTs={story.createdTs} />
            <p className="mt-2 text-xs text-[var(--color-dim)]">
              {tokenAmount(story.tokens!)} {story.asset!.symbol} valued in {cur.toUpperCase()}. Growth is Unwrap&apos;s calculation.
            </p>
            <DataCredit kind={isToken ? "both" : "price"} className="mt-1" />
          </div>
        </div>

        <div className="space-y-5">
          <ClaimPanel story={story} linkKey={key} onClaimed={() => load(true)} />
          <ShareCard
            from={details!.f}
            assetName={story.asset!.name}
            change={story.change!}
            valueNow={money(story.valueNow, cur)}
            theme={details!.t}
          />
          <p className="px-1 text-xs text-[var(--color-dim)]">
            Devnet demo: this is a test token pegged to {story.asset!.symbol}&apos;s real price.{" "}
            <a className="underline" href={explorerAddr(story.gift)} target="_blank" rel="noreferrer">See the gift on Solana Explorer</a>.
          </p>
        </div>
      </div>
    </Shell>
  );
}

function ClaimPanel({ story, linkKey, onClaimed }: { story: Story; linkKey: Keypair | null; onClaimed: () => void }) {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const { setVisible } = useWalletModal();
  const [mode, setMode] = useState<"keep" | "claim">("keep");
  const [addr, setAddr] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sig, setSig] = useState<string | null>(null);

  useEffect(() => { if (publicKey) setAddr(publicKey.toBase58()); }, [publicKey]);
  // On a phone inside WhatsApp or X there is no wallet, so offer Phantom's browser.
  const [noInjectedWallet, setNoInjected] = useState(false);
  useEffect(() => {
    const w = window as any;
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    setNoInjected(mobile && !w.phantom?.solana && !w.solana);
  }, []);

  if (story.status === "claimed") {
    return (
      <div className="glass p-6">
        <h2 className="font-semibold">Claimed</h2>
        <p className="mt-1 text-sm text-[var(--color-mute)]">
          Sent to <a className="underline" href={explorerAddr(story.recipient!)} target="_blank" rel="noreferrer">{shortAddr(story.recipient!)}</a> on {dateLabel(story.settledTs)}. This page keeps tracking what it is worth.
        </p>
        {sig && <a className="mt-2 inline-block text-xs underline" href={explorerTx(sig)} target="_blank" rel="noreferrer">View the claim transaction</a>}
      </div>
    );
  }
  if (story.status === "returned") {
    return <div className="glass p-6 text-sm text-[var(--color-mute)]">This gift went back to its sender after 90 days unclaimed.</div>;
  }

  async function claim() {
    setError(null);
    if (!linkKey) return setError("This link has no key, so it cannot claim the gift.");
    let recipient: PublicKey;
    try { recipient = new PublicKey(addr.trim()); } catch { return setError("That is not a Solana wallet address."); }
    setBusy(true);
    try {
      const r = await fetch("/api/gift/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ gift: story.gift, recipient: recipient.toBase58() }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not claim");
      const tx = Transaction.from(Buffer.from(j.tx, "base64"));
      tx.partialSign(linkKey);
      const signature = await connection.sendRawTransaction(tx.serialize());
      const conf = await connection.confirmTransaction({ signature, blockhash: tx.recentBlockhash!, lastValidBlockHeight: j.lastValidBlockHeight }, "confirmed");
      if (conf.value.err) throw new Error("The claim failed on devnet. Try again.");
      setSig(signature);
      onClaimed();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass p-6">
      <div className="flex gap-2">
        <button className="chip select-card" data-on={mode === "keep"} onClick={() => setMode("keep")}>Keep it here</button>
        <button className="chip select-card" data-on={mode === "claim"} onClick={() => setMode("claim")}>Claim to a wallet</button>
      </div>
      {mode === "keep" ? (
        <p className="mt-4 text-sm leading-relaxed text-[var(--color-mute)]">
          It stays safely locked in the gift. Keep this link and come back any time to see what it is worth. No wallet needed.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-[var(--color-mute)]">Move it to your own Solana wallet. Unwrap pays the network fee.</p>
          <input className="field font-mono text-xs" placeholder="Your Solana wallet address" value={addr} onChange={(e) => setAddr(e.target.value)} />
          {!publicKey && (
            <div className="space-y-2 text-xs text-[var(--color-mute)]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <button className="underline" onClick={() => setVisible(true)}>Connect a wallet to fill it in</button>
                <span>or</span>
                <DemoWalletButton className="underline" label="use a demo wallet" />
              </div>
              {noInjectedWallet && (
                <a className="btn btn-night w-full !py-2 text-sm" href={phantomBrowseUrl(window.location.href)}>
                  Open this gift in Phantom
                </a>
              )}
            </div>
          )}
          {error && <p className="text-sm text-[var(--color-down)]">{error}</p>}
          <button className="btn btn-gecko w-full" disabled={busy || addr.trim().length < 32} onClick={claim}>
            {busy ? "Claiming…" : "Claim my gift"}
          </button>
        </div>
      )}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-28 md:px-6 md:pt-32">
      {children}
      <p className="mt-6 text-center text-sm text-[var(--color-mute)]">
        Want to send one back? <Link href="/send" className="underline">Wrap a gift</Link>
      </p>
    </div>
  );
}
