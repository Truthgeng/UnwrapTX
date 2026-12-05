// Prices for an asset in a local currency, all from Coingecko.
import "server-only";
import { parseAsset } from "@/lib/packs";
import { onchainToken, poolCloses, priceRange, simplePrices, usdTo } from "./coingecko";
import { checkToken } from "./safety";

export type Quote = {
  priceUsd: number;
  priceLocal: number;
  solUsd: number;
  name: string;
  symbol: string;
  image: string | null;
};

export async function quote(assetRef: string, currency: string): Promise<Quote> {
  const asset = parseAsset(assetRef);
  if (!asset) throw new Error("Unknown gift asset");

  if (asset.type === "pack") {
    const ids = Array.from(new Set([asset.pack.cgId, "solana"]));
    const p = await simplePrices(ids, Array.from(new Set(["usd", currency])));
    const priceUsd = p[asset.pack.cgId]?.usd;
    const priceLocal = p[asset.pack.cgId]?.[currency];
    const solUsd = p.solana?.usd;
    if (!priceUsd || !priceLocal || !solUsd) throw new Error(`No Coingecko price for ${asset.pack.symbol} in ${currency.toUpperCase()}`);
    return { priceUsd, priceLocal, solUsd, name: asset.pack.name, symbol: asset.pack.symbol, image: null };
  }

  const report = await checkToken(asset.address);
  if (report.verdict === "blocked") throw new Error(`${report.symbol} did not pass Unwrap's safety check`);
  if (!report.priceUsd) throw new Error("No Coingecko price for this token");
  const [fx, sol] = await Promise.all([usdTo(currency), simplePrices(["solana"], ["usd"])]);
  return {
    priceUsd: report.priceUsd,
    priceLocal: report.priceUsd * fx,
    solUsd: sol.solana.usd,
    name: report.name,
    symbol: report.symbol,
    image: report.image,
  };
}

/** Price history in the local currency, [unix sec, price], oldest first. */
export async function history(assetRef: string, currency: string, fromSec: number, toSec: number): Promise<[number, number][]> {
  const asset = parseAsset(assetRef);
  if (!asset) throw new Error("Unknown gift asset");
  if (asset.type === "pack") {
    // Coingecko needs a window of at least a day to return points.
    const from = Math.min(fromSec, toSec - 86400);
    const prices = await priceRange(asset.pack.cgId, currency, from, toSec);
    return prices.map(([ms, p]) => [Math.floor(ms / 1000), p]);
  }
  const { pools } = await onchainToken(asset.address);
  if (!pools[0]) return [];
  // Hourly candles for gifts under a week old, daily after that.
  const young = toSec - fromSec < 7 * 86400;
  const [closes, fx] = await Promise.all([poolCloses(pools[0].address, young ? "hour" : "day", young ? 24 * 8 : 400), usdTo(currency)]);
  const from = young ? Math.min(fromSec, toSec - 86400) : fromSec - 86400;
  return closes.filter(([t]) => t >= from).map(([t, p]) => [t, p * fx]);
}
