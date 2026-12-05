// Live prices for every pack in the chosen currency.
import { NextRequest, NextResponse } from "next/server";
import { CURRENCIES, PACKS } from "@/lib/packs";
import { simplePrices, supportedCurrencies } from "@/lib/server/coingecko";

export async function GET(req: NextRequest) {
  const currency = (req.nextUrl.searchParams.get("currency") || "ngn").toLowerCase();
  try {
    const supported = new Set(await supportedCurrencies());
    const currencies = CURRENCIES.filter((c) => supported.has(c.code));
    const vs = currencies.some((c) => c.code === currency) ? currency : "usd";
    const prices = await simplePrices(PACKS.map((p) => p.cgId), Array.from(new Set(["usd", vs])));
    return NextResponse.json({
      currency: vs,
      currencies,
      packs: PACKS.map((p) => ({ ...p, priceUsd: prices[p.cgId]?.usd ?? null, priceLocal: prices[p.cgId]?.[vs] ?? null })),
      source: "Coingecko /simple/price",
      at: Math.floor(Date.now() / 1000),
    });
  } catch (e: any) {
    console.error("packs", e, e?.cause);
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
