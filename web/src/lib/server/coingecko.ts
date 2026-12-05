// Coingecko API client. Server only: the key never reaches the browser.
import "server-only";

const PLAN = process.env.COINGECKO_API_PLAN === "demo" ? "demo" : "pro";
// COINGECKO_BASE_URL is only for local tests against a stand-in server.
const BASE = process.env.COINGECKO_BASE_URL || (PLAN === "demo" ? "https://api.coingecko.com/api/v3" : "https://pro-api.coingecko.com/api/v3");
const HEADER = PLAN === "demo" ? "x-cg-demo-api-key" : "x-cg-pro-api-key";

export class CoingeckoError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function cg<T>(path: string, params: Record<string, string | number> = {}, revalidate = 60): Promise<T> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new CoingeckoError("COINGECKO_API_KEY is not set", 500);
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const url = `${BASE}${path}${qs.size ? `?${qs}` : ""}`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { [HEADER]: key, accept: "application/json" }, next: { revalidate } });
  } catch (e: any) {
    throw new CoingeckoError(`Could not reach Coingecko (${e?.cause?.code || e?.message || "network error"})`, 502);
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new CoingeckoError(`Coingecko ${res.status} on ${path}: ${body.slice(0, 200)}`, res.status);
  }
  return res.json() as Promise<T>;
}

/** /simple/price: { [id]: { [vs]: price } } */
export function simplePrices(ids: string[], vs: string[]) {
  return cg<Record<string, Record<string, number>>>("/simple/price", { ids: ids.join(","), vs_currencies: vs.join(",") }, 60);
}

/** /simple/supported_vs_currencies */
export function supportedCurrencies() {
  return cg<string[]>("/simple/supported_vs_currencies", {}, 86400);
}

/** /coins/{id}/market_chart/range: prices as [ms, price] */
export async function priceRange(id: string, vs: string, fromSec: number, toSec: number) {
  const r = await cg<{ prices: [number, number][] }>(`/coins/${id}/market_chart/range`, { vs_currency: vs, from: fromSec, to: toSec }, 300);
  return r.prices;
}

/** /exchange_rates: BTC-based rates; returns how many `code` one US dollar buys. */
export async function usdTo(code: string) {
  if (code === "usd") return 1;
  const r = await cg<{ rates: Record<string, { value: number }> }>("/exchange_rates", {}, 600);
  const usd = r.rates.usd?.value;
  const other = r.rates[code]?.value;
  if (!usd || !other) throw new CoingeckoError(`No exchange rate for ${code}`, 400);
  return other / usd;
}

type JsonApi<A> = { data: { id: string; attributes: A; relationships?: any }; included?: { id: string; type: string; attributes: any }[] };

export type OnchainToken = {
  address: string;
  name: string;
  symbol: string;
  image_url?: string | null;
  price_usd: string | null;
  total_reserve_in_usd?: string | null;
  volume_usd?: { h24?: string | null };
};

/** /onchain/networks/solana/tokens/{address}?include=top_pools */
export async function onchainToken(address: string) {
  const r = await cg<JsonApi<OnchainToken>>(`/onchain/networks/solana/tokens/${address}`, { include: "top_pools" }, 60);
  const pools = (r.included ?? [])
    .filter((x) => x.type === "pool")
    .map((x) => ({
      address: x.attributes.address as string,
      reserveUsd: Number(x.attributes.reserve_in_usd ?? 0),
      createdAt: x.attributes.pool_created_at ? Date.parse(x.attributes.pool_created_at) / 1000 : null,
      name: x.attributes.name as string,
    }))
    .sort((a, b) => b.reserveUsd - a.reserveUsd);
  return { token: r.data.attributes, pools };
}

export type TokenInfo = {
  name: string;
  symbol: string;
  image_url?: string | null;
  gt_score?: number | null;
  mint_authority?: string | null;
  freeze_authority?: string | null;
  holders?: { count?: number | null; distribution_percentage?: Record<string, string | number | null> | null } | null;
};

/** /onchain/networks/solana/tokens/{address}/info */
export async function tokenInfo(address: string) {
  const r = await cg<JsonApi<TokenInfo>>(`/onchain/networks/solana/tokens/${address}/info`, {}, 300);
  return r.data.attributes;
}

/** /onchain/networks/solana/pools/{pool}/ohlcv/{day|hour}: [unix sec, close usd], oldest first */
export async function poolCloses(pool: string, timeframe: "day" | "hour", limit = 400) {
  const r = await cg<{ data: { attributes: { ohlcv_list: number[][] } } }>(
    `/onchain/networks/solana/pools/${pool}/ohlcv/${timeframe}`,
    { limit, currency: "usd" },
    600,
  );
  return r.data.attributes.ohlcv_list.map((c) => [c[0], c[4]] as [number, number]).sort((a, b) => a[0] - b[0]);
}

/** /coins/markets: the coin's logo URL. */
export async function coinImage(id: string) {
  const r = await cg<{ image?: string }[]>("/coins/markets", { vs_currency: "usd", ids: id }, 86400);
  return r[0]?.image ?? null;
}

/** /coins/{id}: the coin's Solana mint and decimals, if it has one. */
export async function solanaPlatform(id: string) {
  const r = await cg<{ symbol: string; detail_platforms?: Record<string, { contract_address?: string; decimal_place?: number | null }> }>(
    `/coins/${id}`,
    { localization: "false", tickers: "false", market_data: "false", community_data: "false", developer_data: "false" },
    86400,
  );
  const p = r.detail_platforms?.solana;
  return p?.contract_address ? { mint: p.contract_address, decimals: p.decimal_place ?? null, symbol: r.symbol.toUpperCase() } : null;
}
