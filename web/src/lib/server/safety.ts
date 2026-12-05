// The safety check for "any Solana token" gifts. Runs on the real mainnet
// token through Coingecko before Unwrap lets anyone wrap it. The rules and the
// verdict are Unwrap's, not Coingecko fields.
import "server-only";
import { onchainToken, tokenInfo } from "./coingecko";

export const RULES = {
  minLiquidityUsd: 50_000,
  minPoolAgeDays: 7,
  maxTop10Pct: 50,
  minGtScore: 40,
};

export type Check = { key: string; label: string; pass: boolean | null; detail: string };

export type SafetyReport = {
  address: string;
  name: string;
  symbol: string;
  image: string | null;
  priceUsd: number | null;
  verdict: "blocked" | "high-risk";
  checks: Check[];
  topPool: string | null;
};

const authorityFree = (v: string | null | undefined) =>
  v == null ? null : v === "" || v.toLowerCase() === "no" || v.toLowerCase() === "none" || v.toLowerCase() === "false";

export async function checkToken(address: string): Promise<SafetyReport> {
  const [{ token, pools }, info] = await Promise.all([onchainToken(address), tokenInfo(address).catch(() => null)]);

  const top = pools[0];
  const liquidity = pools.reduce((s, p) => s + p.reserveUsd, 0) || Number(token.total_reserve_in_usd ?? 0);
  const ageDays = top?.createdAt ? (Date.now() / 1000 - top.createdAt) / 86400 : null;
  const mintFree = authorityFree(info?.mint_authority);
  const freezeFree = authorityFree(info?.freeze_authority);
  const top10Raw = info?.holders?.distribution_percentage?.top_10;
  const top10 = top10Raw == null ? null : Number(top10Raw);
  const gt = info?.gt_score ?? null;

  const checks: Check[] = [
    {
      key: "liquidity",
      label: "Enough liquidity to sell",
      pass: liquidity >= RULES.minLiquidityUsd,
      detail: `$${Math.round(liquidity).toLocaleString("en-US")} in pools (needs $${RULES.minLiquidityUsd.toLocaleString("en-US")})`,
    },
    {
      key: "age",
      label: "Main pool is not brand new",
      pass: ageDays == null ? null : ageDays >= RULES.minPoolAgeDays,
      detail: ageDays == null ? "Pool age unknown" : `${Math.floor(ageDays)} days old (needs ${RULES.minPoolAgeDays})`,
    },
    {
      key: "mint",
      label: "Creator cannot mint more",
      pass: mintFree,
      detail: mintFree == null ? "Unknown" : mintFree ? "Mint authority renounced" : "Mint authority still active",
    },
    {
      key: "freeze",
      label: "Creator cannot freeze wallets",
      pass: freezeFree,
      detail: freezeFree == null ? "Unknown" : freezeFree ? "Freeze authority renounced" : "Freeze authority still active",
    },
    {
      key: "holders",
      label: "Not held by a few wallets",
      pass: top10 == null || Number.isNaN(top10) ? null : top10 <= RULES.maxTop10Pct,
      detail: top10 == null || Number.isNaN(top10) ? "Holder data unavailable" : `Top 10 wallets hold ${top10.toFixed(1)}% (max ${RULES.maxTop10Pct}%)`,
    },
    {
      key: "gt",
      label: "GeckoTerminal trust score",
      pass: gt == null ? null : gt >= RULES.minGtScore,
      detail: gt == null ? "No score" : `GT Score ${Math.round(gt)} (needs ${RULES.minGtScore})`,
    },
  ];

  // Hard rules: liquidity, mint and freeze authority must pass. Unknowns on
  // those three also block, because a gift must be sellable and safe.
  const hard = checks.filter((c) => ["liquidity", "mint", "freeze"].includes(c.key));
  const soft = checks.filter((c) => !["liquidity", "mint", "freeze"].includes(c.key));
  const blocked = hard.some((c) => c.pass !== true) || soft.some((c) => c.pass === false);

  return {
    address,
    name: info?.name || token.name,
    symbol: info?.symbol || token.symbol,
    image: info?.image_url || token.image_url || null,
    priceUsd: token.price_usd ? Number(token.price_usd) : null,
    verdict: blocked ? "blocked" : "high-risk",
    checks,
    topPool: top?.address ?? null,
  };
}
