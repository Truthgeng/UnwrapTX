"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DataCredit from "@/components/DataCredit";
import Link from "next/link";
import { Transaction } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import DemoWalletButton from "@/components/DemoWalletButton";
import { explorerAddr, explorerTx } from "@/lib/chain";
import { dateLabel, money, pct, shortAddr } from "@/lib/format";
import { loadInbox, loadSent, type InboxGift, type SentGift } from "@/lib/link";
import { CURRENCIES, packByKey } from "@/lib/packs";

type Row = {
  gift: string;
  status: "locked" | "claimed" | "returned";
  sender: string;
  recipient: string | null;
  asset: { key: string; name: string; symbol: string };
  tokens: number;
  unlockTs: number;
  createdTs: number;
  settledTs: number;
  valueAtSend: number | null;
  valueNow: number | null;
};
type Totals = {
  sentCount: number;
  peopleGifted: number;
  waitingToBeClaimed: number;
  sentValueAtSend: number;
  sentValueNow: number;
  receivedCount: number;
  peopleWhoGiftedYou: number;
  receivedValueAtSend: number;
  receivedValueNow: number;
};
type Board = { currency: string; sent: Row[]; received: Row[]; totals: Totals };

const RECLAIM_DELAY = 90 * 24 * 3600;
const CURRENCY_KEY = "unwrap.dashboard.currency";

export default function Dashboard() {
  const { publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();
  const { setVisible } = useWalletModal();
  const [tab, setTab] = useState<"sent" | "received">("sent");
  const [currency, setCurrency] = useState("ngn");
  const [board, setBoard] = useState<Board | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState<SentGift[]>([]);
  const [inbox, setInbox] = useState<InboxGift[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; sig?: string } | null>(null);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    setLocal(loadSent());
    setInbox(loadInbox());
    try {
      const c = localStorage.getItem(CURRENCY_KEY) || loadSent()[0]?.details.c;
      if (c && CURRENCIES.some((x) => x.code === c)) setCurrency(c);
    } catch {}
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 30_000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    if (!publicKey) return setBoard(null);
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/gifts?wallet=${publicKey.toBase58()}&currency=${currency}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not load your gifts");
      setBoard(j);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [publicKey, currency]);

  useEffect(() => { load(); }, [load]);

  const localByGift = useMemo(() => new Map(local.map((s) => [s.gift, s])), [local]);
  const receivedIds = new Set((board?.received ?? []).map((g) => g.gift));
  const waiting = inbox.filter((g) => !receivedIds.has(g.gift));
  // Gifts sent from this browser by a wallet that isn't connected now.
  const sentIds = new Set((board?.sent ?? []).map((g) => g.gift));
  const localOnly = local.filter((s) => !sentIds.has(s.gift));

  async function reclaim(gift: string) {
    if (!publicKey || !signTransaction) return setVisible(true);
    setNotice(null);
    try {
      const r = await fetch("/api/gift/reclaim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ gift, sender: publicKey.toBase58() }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not take it back");
      const signed = await signTransaction(Transaction.from(Buffer.from(j.tx, "base64")));
      const sig = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction({ signature: sig, blockhash: signed.recentBlockhash!, lastValidBlockHeight: j.lastValidBlockHeight }, "confirmed");
      setNotice({ text: "The gift is back in your wallet.", sig });
      load();
    } catch (e: any) {
      setNotice({ text: e.message });
    }
  }

  function copy(link: string, id: string) {
    navigator.clipboard.writeText(link);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  // For gifts sent from this browser we know the exact amount typed at send.
  const exactAtSend = (g: Row) => {
    const l = localByGift.get(g.gift);
    return l && l.details.c === (board?.currency ?? currency) ? l.details.v : g.valueAtSend;
  };
  const sentRows = (board?.sent ?? []).map((g) => ({ ...g, valueAtSend: exactAtSend(g) }));
  const t = board?.totals
    ? { ...board.totals, sentValueAtSend: sentRows.reduce((a, g) => a + (g.valueAtSend ?? 0), 0) }
    : undefined;
  const cur = board?.currency ?? currency;

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-28 md:px-6 md:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Your gifts</h1>
          <p className="mt-1 max-w-xl text-sm text-[var(--color-mute)]">
            Everything you&apos;ve sent and everything sent to you, read from the escrow program on Solana devnet and valued now with Coingecko prices.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="field !w-auto !py-2 text-sm"
            value={currency}
            aria-label="Currency"
            onChange={(e) => {
              setCurrency(e.target.value);
              try { localStorage.setItem(CURRENCY_KEY, e.target.value); } catch {}
            }}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>{c.symbol} {c.label}</option>
            ))}
          </select>
          <Link href="/send" className="btn btn-gecko whitespace-nowrap">Send a gift</Link>
        </div>
      </div>

      {!publicKey && (
        <div className="glass mt-8 flex flex-col items-start gap-4 p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="font-semibold">Connect a wallet to see your totals</div>
            <p className="mt-1 text-sm text-[var(--color-mute)]">Gifts are read from the chain by wallet. Links sent or opened in this browser are listed below either way.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-night whitespace-nowrap" onClick={() => setVisible(true)}>Connect wallet</button>
            <DemoWalletButton className="btn btn-ghost whitespace-nowrap" label="Use a demo wallet" />
          </div>
        </div>
      )}

      {publicKey && (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Gifts you sent" value={t ? String(t.sentCount) : "–"} sub={t ? `${t.waitingToBeClaimed} not claimed yet` : loading ? "Loading…" : ""} />
            <Stat label="People you've gifted" value={t ? String(t.peopleGifted) : "–"} sub="Counted when they claim" />
            <Stat label="Gifts you received" value={t ? String(t.receivedCount + waiting.length) : "–"} sub={t ? `${t.receivedCount} in your wallet, ${waiting.length} in links` : ""} />
            <Stat label="People who gifted you" value={t ? String(t.peopleWhoGiftedYou) : "–"} sub="From claimed gifts" />
          </div>

          {t && (t.sentCount > 0 || t.receivedCount > 0) && (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {t.sentCount > 0 ? <ValueCard label="What you gave" atSend={t.sentValueAtSend} now={t.sentValueNow} currency={cur} /> : <EmptyValue label="What you gave" text="Nothing sent from this wallet yet." />}
              {t.receivedCount > 0 ? <ValueCard label="What you got" atSend={t.receivedValueAtSend} now={t.receivedValueNow} currency={cur} /> : <EmptyValue label="What you got" text="Nothing claimed to this wallet yet." />}
            </div>
          )}
        </>
      )}

      {publicKey && t && (t.sentCount > 0 || t.receivedCount > 0) && <DataCredit className="mt-2 text-right" />}
      {error && <p className="mt-4 rounded-xl border border-[rgba(255,58,51,0.35)] bg-[#fff6f5] p-3 text-sm text-[#b3201b]">{error}</p>}
      {notice && (
        <p className="mt-4 rounded-xl border border-[var(--color-line)] bg-white p-3 text-sm">
          {notice.text} {notice.sig && <a className="underline" href={explorerTx(notice.sig)} target="_blank" rel="noreferrer">View transaction</a>}
        </p>
      )}

      <div className="mt-8 flex gap-2" role="tablist">
        <button role="tab" aria-selected={tab === "sent"} className="chip select-card !px-4 !py-2 text-sm" data-on={tab === "sent"} onClick={() => setTab("sent")}>
          Sent {board ? `(${board.sent.length + localOnly.length})` : local.length ? `(${local.length})` : ""}
        </button>
        <button role="tab" aria-selected={tab === "received"} className="chip select-card !px-4 !py-2 text-sm" data-on={tab === "received"} onClick={() => setTab("received")}>
          Received {board ? `(${board.received.length + waiting.length})` : inbox.length ? `(${inbox.length})` : ""}
        </button>
      </div>

      {tab === "sent" && (
        <div className="mt-4 space-y-3">
          {sentRows.map((g) => {
            const l = localByGift.get(g.gift);
            const canReclaim = g.status === "locked" && now >= g.unlockTs + RECLAIM_DELAY;
            return (
              <GiftRow
                key={g.gift}
                title={g.asset.name}
                valueAtSend={g.valueAtSend}
                valueNow={g.valueNow}
                currency={cur}
                status={statusChip(g, now)}
                meta={[
                  `Sent ${dateLabel(g.createdTs)}`,
                  g.status === "claimed" && g.recipient ? `to ${shortAddr(g.recipient)}` : g.status === "locked" && g.unlockTs > now ? `opens ${dateLabel(g.unlockTs)}` : null,
                  g.status === "locked" && g.unlockTs <= now && !canReclaim ? `you can take it back from ${dateLabel(g.unlockTs + RECLAIM_DELAY)} if unclaimed` : null,
                ]}
                actions={
                  <>
                    {l && <button className="btn btn-ghost !py-2 text-sm" onClick={() => copy(l.link, g.gift)}>{copied === g.gift ? "Copied" : "Copy link"}</button>}
                    {l && <a className="btn btn-ghost !py-2 text-sm" href={l.link} target="_blank" rel="noreferrer">Open</a>}
                    {!l && <a className="btn btn-ghost !py-2 text-sm" href={explorerAddr(g.gift)} target="_blank" rel="noreferrer">On explorer</a>}
                    {canReclaim && <button className="btn btn-night !py-2 text-sm" onClick={() => reclaim(g.gift)}>Take it back</button>}
                  </>
                }
              />
            );
          })}
          {localOnly.map((s) => (
            <GiftRow
              key={s.gift}
              title={assetName(s.details.a)}
              valueAtSend={s.details.v}
              valueNow={null}
              currency={s.details.c}
              status={<span className="chip">From another wallet</span>}
              meta={[`Sent ${dateLabel(s.createdAt)} from this browser`, s.unlockTs > now ? `opens ${dateLabel(s.unlockTs)}` : null]}
              actions={
                <>
                  <button className="btn btn-ghost !py-2 text-sm" onClick={() => copy(s.link, s.gift)}>{copied === s.gift ? "Copied" : "Copy link"}</button>
                  <a className="btn btn-ghost !py-2 text-sm" href={s.link} target="_blank" rel="noreferrer">Open</a>
                </>
              }
            />
          ))}
          {publicKey && board && board.sent.length + localOnly.length === 0 && (
            <Empty text="You haven't sent a gift from this wallet yet." cta />
          )}
          {!publicKey && local.length === 0 && <Empty text="No gifts sent from this browser yet." cta />}
        </div>
      )}

      {tab === "received" && (
        <div className="mt-4 space-y-3">
          {(board?.received ?? []).map((g) => (
            <GiftRow
              key={g.gift}
              title={g.asset.name}
              valueAtSend={g.valueAtSend}
              valueNow={g.valueNow}
              currency={cur}
              status={<span className="chip chip-gecko">In your wallet</span>}
              meta={[`From ${shortAddr(g.sender)}`, `claimed ${dateLabel(g.settledTs)}`]}
              actions={<a className="btn btn-ghost !py-2 text-sm" href={explorerAddr(g.gift)} target="_blank" rel="noreferrer">On explorer</a>}
            />
          ))}
          {waiting.map((g) => (
            <GiftRow
              key={g.gift}
              title={assetName(g.details.a)}
              valueAtSend={g.details.v}
              valueNow={null}
              currency={g.details.c}
              status={<span className="chip chip-risk">In a link</span>}
              meta={[`From ${g.details.f || "someone"}`, `opened here ${dateLabel(g.firstSeen)}`]}
              actions={<a className="btn btn-gecko !py-2 text-sm" href={g.link}>Open gift</a>}
            />
          ))}
          {(board?.received.length ?? 0) + waiting.length === 0 && (
            <Empty text={publicKey ? "Nothing here yet. Gifts show up once you open their link here or claim them to this wallet." : "Gifts you open in this browser show up here."} />
          )}
        </div>
      )}
    </div>
  );
}

function assetName(ref: string) {
  return ref.startsWith("pack:") ? packByKey(ref.slice(5))?.name ?? "Gift" : "Solana token";
}

function statusChip(g: Row, now: number) {
  if (g.status === "claimed") return <span className="chip chip-gecko">Claimed</span>;
  if (g.status === "returned") return <span className="chip">Taken back</span>;
  if (g.unlockTs > now) return <span className="chip chip-sol">Locked</span>;
  return <span className="chip chip-risk">Open, not claimed</span>;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="glass p-5">
      <div className="text-sm text-[var(--color-mute)]">{label}</div>
      <div className="mt-2 text-4xl font-bold tracking-tight">{value}</div>
      {sub && <div className="mt-1 text-xs text-[var(--color-dim)]">{sub}</div>}
    </div>
  );
}

function EmptyValue({ label, text }: { label: string; text: string }) {
  return (
    <div className="glass p-5">
      <div className="text-sm text-[var(--color-mute)]">{label}</div>
      <div className="mt-2 text-sm text-[var(--color-dim)]">{text}</div>
    </div>
  );
}

function ValueCard({ label, atSend, now, currency }: { label: string; atSend: number; now: number; currency: string }) {
  const change = atSend > 0 ? now / atSend - 1 : 0;
  return (
    <div className="glass flex items-end justify-between gap-4 p-5">
      <div>
        <div className="text-sm text-[var(--color-mute)]">{label}</div>
        <div className="mt-2 text-2xl font-bold tracking-tight">{money(now, currency, { compact: true })}</div>
        <div className="mt-1 text-xs text-[var(--color-dim)]">worth {money(atSend, currency, { compact: true })} when sent</div>
      </div>
      {atSend > 0 && (
        <span className="mono rounded-full px-3 py-1 text-sm font-semibold" style={{ color: change >= 0 ? "var(--color-up)" : "var(--color-down)", background: change >= 0 ? "var(--color-gecko-tint)" : "#ffe9e8" }}>
          {pct(change)}
        </span>
      )}
    </div>
  );
}

function GiftRow(p: {
  title: string;
  valueAtSend: number | null;
  valueNow: number | null;
  currency: string;
  status: React.ReactNode;
  meta: (string | null)[];
  actions: React.ReactNode;
}) {
  const change = p.valueNow != null && p.valueAtSend ? p.valueNow / p.valueAtSend - 1 : null;
  return (
    <div className="glass flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{p.title}</span>
          {p.status}
        </div>
        <div className="mt-1 text-sm text-[var(--color-mute)]">{p.meta.filter(Boolean).join(" · ")}</div>
      </div>
      <div className="flex flex-wrap items-center gap-4 md:flex-nowrap">
        <div className="text-left md:text-right">
          <div className="font-semibold">{p.valueNow != null ? money(p.valueNow, p.currency) : p.valueAtSend != null ? money(p.valueAtSend, p.currency) : "–"}</div>
          <div className="text-xs text-[var(--color-dim)]">
            {p.valueNow != null && p.valueAtSend != null ? (
              <>
                from {money(p.valueAtSend, p.currency)}{" "}
                {change != null && <span style={{ color: change >= 0 ? "var(--color-up)" : "var(--color-down)" }}>{pct(change)}</span>}
              </>
            ) : (
              "value when sent"
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">{p.actions}</div>
      </div>
    </div>
  );
}

function Empty({ text, cta = false }: { text: string; cta?: boolean }) {
  return (
    <div className="glass p-10 text-center text-[var(--color-mute)]">
      {text}
      {cta && (
        <div className="mt-4">
          <Link href="/send" className="btn btn-gecko">Send your first gift</Link>
        </div>
      )}
    </div>
  );
}
