"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Keypair, LAMPORTS_PER_SOL, Transaction } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import GiftBox from "@/components/GiftBox";
import TokenCheck, { type SafetyReport } from "@/components/TokenCheck";
import { usePacks } from "@/components/LivePacks";
import { explorerTx } from "@/lib/chain";
import { money, tokenAmount } from "@/lib/format";
import { buildGiftLink, saveSent, type GiftDetails } from "@/lib/link";
import DemoWalletButton, { useDemoWallet } from "@/components/DemoWalletButton";
import DataCredit from "@/components/DataCredit";
import MainnetQuote from "@/components/MainnetQuote";
import { currencySymbol, THEMES, themeByKey } from "@/lib/packs";

type OpenMode = "christmas" | "now" | "demo" | "date";

const QUICK: Record<string, number[]> = {
  ngn: [5000, 10000, 20000, 50000],
  usd: [5, 10, 25, 50],
  ghs: [50, 100, 250, 500],
  kes: [500, 1000, 2500, 5000],
  zar: [100, 200, 500, 1000],
  gbp: [5, 10, 20, 50],
  eur: [5, 10, 20, 50],
};

function christmasMorning() {
  const now = new Date();
  let d = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  if (d.getTime() <= now.getTime()) d = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
  return Math.floor(d.getTime() / 1000);
}

export default function SendPage() {
  const [step, setStep] = useState(1);
  const [currency, setCurrency] = useState("ngn");
  const { data: packs, error: packsError } = usePacks(currency);
  const [asset, setAsset] = useState<string>("pack:gold");
  const [tokenReport, setTokenReport] = useState<SafetyReport | null>(null);
  const [amount, setAmount] = useState<string>("20000");
  const [theme, setTheme] = useState<string>("christmas");
  const [from, setFrom] = useState("");
  const [note, setNote] = useState("");
  const [openMode, setOpenMode] = useState<OpenMode>("christmas");
  const [customDate, setCustomDate] = useState("");

  const { connection } = useConnection();
  const wallet = useWallet();
  const { setVisible } = useWalletModal();
  const { isDemo } = useDemoWallet();
  const [balance, setBalance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ link: string; signature: string; summary: any; unlockTs: number } | null>(null);

  useEffect(() => {
    if (!wallet.publicKey) return setBalance(null);
    const pk = wallet.publicKey;
    const load = () => connection.getBalance(pk).then((b) => setBalance(b / LAMPORTS_PER_SOL)).catch(() => setBalance(null));
    load();
    window.addEventListener("unwrap:demo-funded", load);
    return () => window.removeEventListener("unwrap:demo-funded", load);
  }, [wallet.publicKey, connection, step]);

  const selectedPack = asset.startsWith("pack:") ? packs?.packs.find((p) => `pack:${p.key}` === asset) : null;
  const priceLocal = selectedPack?.priceLocal ?? null;
  const assetName = selectedPack?.name ?? (tokenReport ? `${tokenReport.name} (${tokenReport.symbol})` : "");
  const assetSymbol = selectedPack?.symbol ?? tokenReport?.symbol ?? "";
  const amt = Number(amount) || 0;

  const unlockTs = useMemo(() => {
    const now = Math.floor(Date.now() / 1000);
    if (openMode === "now") return now - 120; // chain clock can trail the wall clock
    if (openMode === "demo") return now + 120;
    if (openMode === "date" && customDate) return Math.floor(new Date(customDate).getTime() / 1000);
    return christmasMorning();
  }, [openMode, customDate, step]);

  const openLabel =
    openMode === "now" ? "Opens straight away" :
    openMode === "demo" ? "Opens 2 minutes after sending" :
    new Date(unlockTs * 1000).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  async function send() {
    setError(null);
    if (!wallet.publicKey || !wallet.signTransaction) return setVisible(true);
    setBusy(true);
    try {
      const giftId = crypto.getRandomValues(new Uint8Array(16));
      const linkKey = Keypair.generate();
      const res = await fetch("/api/gift/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sender: wallet.publicKey.toBase58(),
          claimKey: linkKey.publicKey.toBase58(),
          asset,
          currency,
          amount: amt,
          unlockTs,
          giftId: Array.from(giftId, (b) => b.toString(16).padStart(2, "0")).join(""),
        }),
      });
      const prep = await res.json();
      if (!res.ok) throw new Error(prep.error || "Could not prepare the gift");

      const tx = Transaction.from(Buffer.from(prep.tx, "base64"));
      const signed = await wallet.signTransaction(tx);
      const signature = await connection.sendRawTransaction(signed.serialize());
      const conf = await connection.confirmTransaction(
        { signature, blockhash: tx.recentBlockhash!, lastValidBlockHeight: prep.lastValidBlockHeight },
        "confirmed",
      );
      if (conf.value.err) throw new Error("The transaction failed on devnet. Try again.");

      const details: GiftDetails = { f: from.trim() || "Someone", n: note.trim(), t: theme, a: asset, c: currency, v: amt };
      const link = buildGiftLink(window.location.origin, prep.gift, linkKey, details);
      saveSent({ gift: prep.gift, link, details, unlockTs, createdAt: Math.floor(Date.now() / 1000), signature });
      setDone({ link, signature, summary: prep.summary, unlockTs });
      setStep(5);
    } catch (e: any) {
      setError(friendly(e?.message || String(e)));
    } finally {
      setBusy(false);
    }
  }

  const canNext =
    (step === 1 && (asset.startsWith("pack:") || tokenReport?.verdict === "high-risk")) ||
    (step === 2 && amt > 0) ||
    (step === 3 && (openMode !== "date" || unlockTs > 0));

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-28 md:px-6 md:pt-32">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{step === 5 ? "Your gift is wrapped" : "Wrap a gift"}</h1>
        {step < 5 && (
          <ol className="flex gap-1.5 text-xs text-[var(--color-mute)]" aria-label="Progress">
            {["Gift", "Amount", "Wrap", "Send"].map((s, i) => (
              <li key={s} className={`chip mono ${step === i + 1 ? "chip-gecko" : ""}`}>
                {s}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        <div className="glass p-5 md:p-7">
          {step === 1 && (
            <div className="rise">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">What are you giving?</h2>
                <select className="field !w-auto !py-2" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency">
                  {(packs?.currencies ?? [{ code: "ngn", label: "Naira", symbol: "₦" }]).map((c) => (
                    <option key={c.code} value={c.code}>{c.label} ({c.code.toUpperCase()})</option>
                  ))}
                </select>
              </div>
              {packsError && <p className="mt-3 text-sm text-[var(--color-down)]">{packsError}</p>}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(packs?.packs ?? []).map((p) => (
                  <button
                    key={p.key}
                    onClick={() => { setAsset(`pack:${p.key}`); setTokenReport(null); }}
                    className="select-card rounded-2xl border border-[var(--color-line)] bg-white p-4 text-left"
                    data-on={asset === `pack:${p.key}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{p.name}</span>
                      <span className="chip">{p.symbol}</span>
                    </div>
                    <div className="mt-1 text-sm text-[var(--color-mute)]">{p.line}</div>
                    <div className="mt-2 text-sm tabular-nums">
                      1 {p.symbol} = {p.priceLocal != null ? money(p.priceLocal, packs!.currency) : "n/a"}
                    </div>
                  </button>
                ))}
                {!packs && !packsError && Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[110px] animate-pulse rounded-2xl bg-[var(--color-grid)]" />)}
              </div>
              <DataCredit className="mt-3" />
              <div className="mt-6 border-t border-[var(--color-line)] pt-6">
                <h3 className="font-semibold">Or any Solana token</h3>
                <p className="mt-1 text-sm text-[var(--color-mute)]">
                  Memecoins included. Unwrap checks the real token through Coingecko first. Tokens that fail are blocked; tokens that pass are labelled high risk.
                </p>
                <TokenCheck
                  selected={asset.startsWith("token:")}
                  onResult={(r) => {
                    setTokenReport(r);
                    if (r && r.verdict === "high-risk") setAsset(`token:${r.address}`);
                    else if (asset.startsWith("token:")) setAsset("pack:gold");
                  }}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="rise">
              <h2 className="text-xl font-semibold">How much is the gift?</h2>
              <p className="mt-1 text-sm text-[var(--color-mute)]">In {currency.toUpperCase()}. Unwrap converts it at the live Coingecko price when you send.</p>
              <div className="mt-5 flex items-center gap-2">
                <span className="text-3xl font-bold text-[var(--color-mute)]">{currencySymbol(currency)}</span>
                <input
                  className="field !text-3xl !font-bold"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  aria-label="Amount"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(QUICK[currency] ?? QUICK.usd).map((q) => (
                  <button key={q} className="chip select-card" data-on={amt === q} onClick={() => setAmount(String(q))}>
                    {money(q, currency)}
                  </button>
                ))}
              </div>
              {priceLocal && amt > 0 && (
                <p className="mt-5 text-sm text-[var(--color-mute)]">
                  About <b className="text-[var(--color-ink)]">{tokenAmount(amt / priceLocal)} {assetSymbol}</b> at today&apos;s price.
                </p>
              )}
              {tokenReport && (
                <p className="mt-5 text-sm text-[var(--color-mute)]">
                  About <b className="text-[var(--color-ink)]">{tokenAmount((amt / (tokenReport.priceUsd || 1)) / ((packs?.packs.find((p) => p.key === "usd")?.priceLocal ?? 1)))} {tokenReport.symbol}</b> at today&apos;s price.
                </p>
              )}
              {amt > 0 && <DataCredit kind={tokenReport ? "both" : "price"} className="mt-2" />}
              {amt > 0 && <MainnetQuote asset={asset} currency={currency} amount={amt} />}
            </div>
          )}

          {step === 3 && (
            <div className="rise space-y-6">
              <div>
                <h2 className="text-xl font-semibold">Wrap it</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {THEMES.map((t) => (
                    <button key={t.key} className="chip select-card" data-on={theme === t.key} onClick={() => setTheme(t.key)}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="text-sm text-[var(--color-mute)]">From</span>
                <input className="field mt-1" maxLength={40} placeholder="Your name" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label className="block">
                <span className="text-sm text-[var(--color-mute)]">Note (they see it when they unwrap)</span>
                <textarea className="field mt-1 min-h-[96px]" maxLength={280} placeholder="Merry Christmas. Don't spend it, watch it." value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div>
                <span className="text-sm text-[var(--color-mute)]">When does it open?</span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {([
                    ["christmas", "Christmas morning", "25 December, 00:00 your time"],
                    ["now", "Open now", "They can unwrap it straight away"],
                    ["date", "Pick a date", "Birthday, New Year, anything"],
                    ["demo", "In 2 minutes", "For trying the countdown"],
                  ] as const).map(([k, t, s]) => (
                    <button key={k} onClick={() => setOpenMode(k)} className="select-card rounded-2xl border border-[var(--color-line)] bg-white p-3 text-left" data-on={openMode === k}>
                      <div className="font-medium">{t}</div>
                      <div className="text-xs text-[var(--color-mute)]">{s}</div>
                    </button>
                  ))}
                </div>
                {openMode === "date" && (
                  <input type="datetime-local" className="field mt-3" value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="rise">
              <h2 className="text-xl font-semibold">Check and send</h2>
              <dl className="mt-5 divide-y divide-[var(--color-line)] text-sm">
                <Row k="Gift" v={assetName} />
                <Row k="Amount" v={`${money(amt, currency)}${priceLocal ? `, about ${tokenAmount(amt / priceLocal)} ${assetSymbol}` : ""}`} />
                <Row k="Wrapping" v={themeByKey(theme).label} />
                <Row k="From" v={from.trim() || "Someone"} />
                <Row k="Opens" v={openLabel} />
                <Row k="Network" v="Solana devnet (test tokens, no real money)" />
              </dl>
              <DataCredit kind={asset.startsWith("token:") ? "both" : "price"} className="mt-2" />
              {isDemo && balance != null && balance < 0.03 && (
                <p className="mt-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-gecko-tint)] p-3 text-sm text-[var(--color-gecko-deep)]">
                  Topping up your demo wallet with free devnet SOL. This takes a few seconds.
                </p>
              )}
              {!isDemo && wallet.publicKey && balance != null && balance < 0.05 && (
                <p className="mt-4 rounded-xl border border-[var(--color-prize)] bg-[#fff8db] p-3 text-sm">
                  Your wallet has {balance.toFixed(3)} devnet SOL. Get free devnet SOL at{" "}
                  <a className="underline" href="https://faucet.solana.com" target="_blank" rel="noreferrer">faucet.solana.com</a>, and set Phantom to devnet.
                </p>
              )}
              {error && <p className="mt-4 rounded-xl border border-[rgba(255,58,51,0.35)] bg-[#fff6f5] p-3 text-sm text-[#b3201b]">{error}</p>}
              <button className="btn btn-gecko mt-6 w-full" disabled={busy} onClick={send}>
                {!wallet.publicKey ? "Connect wallet to send" : busy ? "Wrapping…" : "Wrap and send"}
              </button>
              {isDemo && (
                <p className="mt-3 text-center text-xs text-[var(--color-mute)]">
                  Sending from your demo wallet{balance != null ? ` (${balance.toFixed(3)} devnet SOL)` : ""}. Switch to your own wallet from the wallet menu at the top.
                </p>
              )}
              {!wallet.publicKey && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-[var(--color-mute)]">
                  <span>No wallet?</span>
                  <DemoWalletButton className="btn btn-ghost !py-2 text-sm" label="Use a demo wallet" />
                </div>
              )}
              <p className="mt-3 text-xs text-[var(--color-dim)]">
                You pay the gift&apos;s value in devnet SOL at the real SOL price. Unwrap issues a test token pegged to {assetSymbol || "the asset"} and locks it in the escrow program, in one transaction.
              </p>
            </div>
          )}

          {step === 5 && done && <Done done={done} currency={currency} />}

          {step < 5 && (
            <div className="mt-8 flex justify-between gap-3">
              <button className="btn btn-ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1 || busy}>
                Back
              </button>
              {step < 4 && (
                <button className="btn btn-gecko" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
                  Next
                </button>
              )}
            </div>
          )}
        </div>

        <aside className="glass hidden p-6 text-center lg:block">
          <GiftBox open={step === 5} theme={theme} size={200} />
          <p className="mt-4 text-sm text-[var(--color-mute)]">{themeByKey(theme).greeting}</p>
          <p className="mt-1 text-lg font-semibold">{assetName || "Pick a gift"}</p>
          {amt > 0 && <p className="text-2xl font-bold tabular-nums">{money(amt, currency)}</p>}
          <p className="mt-3 text-xs text-[var(--color-dim)]">{openLabel}</p>
        </aside>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-6 py-3">
      <dt className="text-[var(--color-mute)]">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

function Done({ done, currency }: { done: { link: string; signature: string; summary: any; unlockTs: number }; currency: string }) {
  const [copied, setCopied] = useState(false);
  const text = `I sent you a gift. Open it here: ${done.link}`;
  return (
    <div className="rise">
      <div className="flex items-center gap-3">
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
          <circle cx="17" cy="17" r="16" fill="rgba(63,191,127,0.15)" stroke="var(--color-up)" />
          <path d="M10 17.5l4.5 4.5L24 12.5" fill="none" stroke="var(--color-up)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="draw" />
        </svg>
        <p className="text-lg font-semibold">
          {done.summary.symbol} worth {money(done.summary.fiat, currency)} is locked on Solana.
        </p>
      </div>
      <p className="mt-4 text-sm text-[var(--color-mute)]">
        Send this link privately. Whoever holds it can open the gift. It is saved in Your gifts on this browser too.
      </p>
      <div className="mt-3 break-all rounded-2xl border border-[var(--color-line)] bg-white p-3 font-mono text-xs">{done.link}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className="btn btn-gecko"
          onClick={() => {
            navigator.clipboard.writeText(done.link);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
          Send on WhatsApp
        </a>
        <a className="btn btn-ghost" href={done.link} target="_blank" rel="noreferrer">
          Preview the gift
        </a>
      </div>
      <p className="mt-5 text-xs text-[var(--color-dim)]">
        <a className="underline" href={explorerTx(done.signature)} target="_blank" rel="noreferrer">View the transaction on Solana Explorer</a>
        {" · "}
        <Link className="underline" href="/gifts">Your gifts</Link>
      </p>
    </div>
  );
}

function friendly(msg: string) {
  if (/User rejected|rejected the request/i.test(msg)) return "You cancelled in your wallet. Nothing was sent.";
  if (/insufficient|0x1\b|Attempt to debit/i.test(msg)) return "Not enough devnet SOL. Get some free at faucet.solana.com.";
  if (/blockhash/i.test(msg)) return "The network was slow. Try again.";
  return msg;
}
