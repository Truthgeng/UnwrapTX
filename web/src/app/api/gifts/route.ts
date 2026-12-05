// A wallet's gift dashboard, read straight from the escrow program on devnet:
// gifts it sent and gifts claimed to it, valued now with Coingecko prices.
import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { CURRENCIES, PACKS } from "@/lib/packs";
import { testMintFor } from "@/lib/chain";
import { simplePrices, usdTo } from "@/lib/server/coingecko";
import { authority, program } from "@/lib/server/solana";

// Gift layout after the 8-byte discriminator: gift_id[16], sender, claim_key, mint, recipient.
const SENDER_OFFSET = 8 + 16;
const RECIPIENT_OFFSET = 8 + 16 + 32 * 3;
const STATUS = ["locked", "claimed", "returned"] as const;

export async function GET(req: NextRequest) {
  try {
    const p = req.nextUrl.searchParams;
    const wallet = new PublicKey(p.get("wallet") || p.get("sender") || "");
    const currency = (p.get("currency") || "ngn").toLowerCase();
    if (!CURRENCIES.some((c) => c.code === currency)) return NextResponse.json({ error: "Unsupported currency" }, { status: 400 });

    const accounts = (program().account as any).gift;
    const [sentRaw, receivedRaw] = await Promise.all([
      accounts.all([{ memcmp: { offset: SENDER_OFFSET, bytes: wallet.toBase58() } }]),
      accounts.all([{ memcmp: { offset: RECIPIENT_OFFSET, bytes: wallet.toBase58() } }]),
    ]);

    // Map each pack's test token back to its pack, so we can price it now.
    const auth = authority().publicKey;
    const mintToPack = new Map<string, (typeof PACKS)[number]>();
    for (const pack of PACKS) mintToPack.set((await testMintFor(`pack:${pack.key}`, auth)).mint.toBase58(), pack);

    const ids = Array.from(new Set([...PACKS.map((x) => x.cgId)]));
    const [prices, fx] = await Promise.all([simplePrices(ids, [currency]).catch(() => ({}) as Record<string, Record<string, number>>), usdTo(currency).catch(() => null)]);

    const shape = (g: any) => {
      const a = g.account;
      const pack = mintToPack.get(a.mint.toBase58());
      const tokens = Number(a.amount.toString()) / 1e9;
      const priceNow = pack ? prices[pack.cgId]?.[currency] : undefined;
      const usdAtSend = a.usdCentsAtSend.toNumber() / 100;
      return {
        gift: g.publicKey.toBase58(),
        status: STATUS[a.status] ?? "locked",
        sender: a.sender.toBase58(),
        recipient: a.status === 1 ? a.recipient.toBase58() : null,
        asset: pack ? { key: pack.key, name: pack.name, symbol: pack.symbol } : { key: "token", name: "Solana token", symbol: "" },
        tokens,
        unlockTs: a.unlockTs.toNumber(),
        createdTs: a.createdTs.toNumber(),
        settledTs: a.settledTs.toNumber(),
        usdAtSend,
        valueAtSend: fx ? usdAtSend * fx : null,
        valueNow: priceNow ? tokens * priceNow : null,
      };
    };

    const sent = sentRaw.map(shape).sort((x: any, y: any) => y.createdTs - x.createdTs);
    const received = receivedRaw.map(shape).sort((x: any, y: any) => y.settledTs - x.settledTs);
    const sum = (xs: any[], k: "valueAtSend" | "valueNow") => xs.reduce((t, x) => t + (x[k] ?? x.valueAtSend ?? 0), 0);

    return NextResponse.json({
      currency,
      sent,
      received,
      // Kept for older clients that read `gifts`.
      gifts: sent.map((g: any) => ({ gift: g.gift, status: g.status, unlockTs: g.unlockTs, createdTs: g.createdTs, usdAtSend: g.usdAtSend })),
      totals: {
        sentCount: sent.length,
        peopleGifted: new Set(sent.filter((g: any) => g.recipient).map((g: any) => g.recipient)).size,
        waitingToBeClaimed: sent.filter((g: any) => g.status === "locked").length,
        sentValueAtSend: sum(sent, "valueAtSend"),
        sentValueNow: sum(sent, "valueNow"),
        receivedCount: received.length,
        peopleWhoGiftedYou: new Set(received.map((g: any) => g.sender)).size,
        receivedValueAtSend: sum(received, "valueAtSend"),
        receivedValueNow: sum(received, "valueNow"),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
