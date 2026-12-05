// Everything the gift page shows: the on-chain gift plus its growth story
// from Coingecko (value when sent, value now, price history since).
import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { testMintFor } from "@/lib/chain";
import { parseAsset, TEST_DECIMALS } from "@/lib/packs";
import { history, quote } from "@/lib/server/pricing";
import { authority, fetchGift } from "@/lib/server/solana";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  try {
    const giftAddr = new PublicKey(sp.get("gift") || "");
    const assetRef = sp.get("asset") || "";
    const currency = (sp.get("currency") || "usd").toLowerCase();
    const reveal = sp.get("reveal") === "1";
    if (!parseAsset(assetRef)) return NextResponse.json({ error: "Unknown gift asset" }, { status: 400 });

    const gift = await fetchGift(giftAddr);
    if (!gift) return NextResponse.json({ error: "Gift not found on devnet" }, { status: 404 });

    const { mint } = await testMintFor(assetRef, authority().publicKey);
    if (!mint.equals(gift.mint)) {
      return NextResponse.json({ error: "This link's details do not match the gift on chain" }, { status: 400 });
    }

    const now = Math.floor(Date.now() / 1000);
    const base = {
      gift: giftAddr.toBase58(),
      status: gift.status === 0 ? "locked" : gift.status === 1 ? "claimed" : "returned",
      unlockTs: gift.unlockTs.toNumber(),
      createdTs: gift.createdTs.toNumber(),
      settledTs: gift.settledTs.toNumber(),
      recipient: gift.status === 1 ? gift.recipient.toBase58() : null,
      sender: gift.sender.toBase58(),
      usdAtSend: gift.usdCentsAtSend.toNumber() / 100,
      open: now >= gift.unlockTs.toNumber(),
      now,
    };
    // Before it opens, or before the recipient unwraps it, keep the contents private.
    if (!base.open || !reveal) return NextResponse.json(base);

    const tokens = Number(gift.amount.toString()) / 10 ** TEST_DECIMALS;
    const [q, series] = await Promise.all([quote(assetRef, currency), history(assetRef, currency, base.createdTs, now)]);
    const valueNow = tokens * q.priceLocal;
    // Value when sent: the price point closest to the send time.
    const atSend = series.length
      ? series.reduce((best, p) => (Math.abs(p[0] - base.createdTs) < Math.abs(best[0] - base.createdTs) ? p : best))[1]
      : q.priceLocal;
    // The sender's typed amount (from the link) is the exact value at send.
    // Use it only when it agrees with the chain's record, so an edited link
    // cannot fake the growth story.
    const typed = Number(sp.get("sent"));
    const approx = tokens * atSend;
    const valueAtSend = typed > 0 && Math.abs(typed / approx - 1) < 0.05 ? typed : approx;

    return NextResponse.json({
      ...base,
      asset: { ref: assetRef, name: q.name, symbol: q.symbol, image: q.image },
      tokens,
      currency,
      priceNow: q.priceLocal,
      valueNow,
      valueAtSend,
      change: valueAtSend ? valueNow / valueAtSend - 1 : 0,
      series: series.map(([t, p]) => [t, p * tokens]),
      source: "Coingecko",
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not load the gift" }, { status: 400 });
  }
}
