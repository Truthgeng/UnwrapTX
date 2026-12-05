// What a gift would buy on mainnet, as a live read-only Jupiter quote.
// Nothing is swapped and no wallet is involved. The Solana mint of each
// asset (cbBTC for Bitcoin, the xStock tokens) comes from Coingecko.
import { NextRequest, NextResponse } from "next/server";
import { CURRENCIES, parseAsset } from "@/lib/packs";
import { onchainToken, solanaPlatform } from "@/lib/server/coingecko";
import { quote } from "@/lib/server/pricing";

const SOL_MINT = "So11111111111111111111111111111111111111112";
// Bitcoin itself has no Solana mint; on mainnet the gift would hold Coinbase's cbBTC.
const MAINNET_COIN: Record<string, string> = { btc: "coinbase-wrapped-btc" };
const JUP = process.env.JUPITER_QUOTE_URL || "https://lite-api.jup.ag/swap/v1/quote";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const assetRef = p.get("asset") || "";
  const currency = (p.get("currency") || "ngn").toLowerCase();
  const amount = Number(p.get("amount"));
  const asset = parseAsset(assetRef);
  if (!asset || !(amount > 0) || !CURRENCIES.some((c) => c.code === currency)) return NextResponse.json({ available: false }, { status: 400 });

  try {
    const q = await quote(assetRef, currency);
    const usd = (amount / q.priceLocal) * q.priceUsd;
    const lamports = Math.round((usd / q.solUsd) * 1e9);
    if (lamports <= 0) return NextResponse.json({ available: false });

    if (asset.type === "pack" && asset.pack.key === "sol") {
      return json({ available: true, out: lamports / 1e9, symbol: "SOL", mint: SOL_MINT, solIn: lamports / 1e9, source: "direct" });
    }

    let target: { mint: string; decimals: number | null; symbol: string } | null = null;
    if (asset.type === "pack") {
      const t = await solanaPlatform(MAINNET_COIN[asset.pack.key] ?? asset.pack.cgId);
      // Use the token's usual spelling (cbBTC, GLDx) rather than Coingecko's upper-cased symbol.
      if (t) target = { ...t, symbol: asset.pack.key === "btc" ? "cbBTC" : asset.pack.symbol };
    }
    else {
      const { token } = await onchainToken(asset.address);
      target = { mint: asset.address, decimals: (token as any).decimals ?? null, symbol: token.symbol };
    }
    if (!target || target.decimals == null) return json({ available: false });

    const url = `${JUP}?inputMint=${SOL_MINT}&outputMint=${target.mint}&amount=${lamports}&slippageBps=50&restrictIntermediateTokens=true`;
    const r = await fetch(url, { headers: { accept: "application/json", ...(process.env.JUPITER_API_KEY ? { "x-api-key": process.env.JUPITER_API_KEY } : {}) }, next: { revalidate: 30 } });
    if (!r.ok) return json({ available: false });
    const j = (await r.json()) as { outAmount?: string };
    if (!j.outAmount) return json({ available: false });
    return json({ available: true, out: Number(j.outAmount) / 10 ** target.decimals, symbol: target.symbol, mint: target.mint, solIn: lamports / 1e9, source: "jupiter" });
  } catch {
    return json({ available: false });
  }
}

function json(body: unknown) {
  return NextResponse.json(body, { headers: { "cache-control": "public, s-maxage=30" } });
}
