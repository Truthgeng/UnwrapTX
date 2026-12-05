// Off-chain token metadata JSON (name, symbol, logo) that wallets read for
// Unwrap's devnet test tokens. Logos come from Coingecko.
import { NextResponse } from "next/server";
import { parseAsset } from "@/lib/packs";
import { coinImage, onchainToken } from "@/lib/server/coingecko";
import { tokenLabel } from "@/lib/server/metadata";

export async function GET(_req: Request, ctx: { params: Promise<{ asset: string }> }) {
  const ref = decodeURIComponent((await ctx.params).asset);
  const asset = parseAsset(ref);
  if (!asset) return NextResponse.json({ error: "Unknown asset" }, { status: 404 });
  let image: string | null = null;
  let fallback: { name: string; symbol: string } | undefined;
  try {
    if (asset.type === "pack") image = await coinImage(asset.pack.cgId);
    else {
      const { token } = await onchainToken(asset.address);
      image = token.image_url ?? null;
      fallback = { name: token.name, symbol: token.symbol };
    }
  } catch {}
  const { name, symbol } = tokenLabel(ref, fallback);
  const tracks = asset.type === "pack" ? asset.pack.cgId : asset.address;
  return NextResponse.json(
    {
      name,
      symbol,
      description: `Unwrap devnet test token. Tracks the Coingecko price of ${tracks}. Not the real asset and has no value.`,
      image,
      external_url: "https://unwraptx.vercel.app",
    },
    { headers: { "cache-control": "public, s-maxage=86400" } },
  );
}
