// A local stand-in for the Coingecko API, returning the same response shapes.
// Used only by tests/e2e.ts so the full flow can run without network access.
import { createServer } from "node:http";

const USD: Record<string, number> = {
  bitcoin: 92000,
  "gold-xstock": 398.4,
  "apple-xstock": 312.6,
  "sp500-xstock": 740.6,
  solana: 140,
  "usd-coin": 1,
};
const FX: Record<string, number> = { usd: 1, ngn: 1460, ghs: 15.2, kes: 129, zar: 18.1, gbp: 0.79, eur: 0.92 };
const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const RUG = "RUGzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz1";

function json(res: any, body: unknown, status = 200) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

export function startMock(port: number) {
  const server = createServer((req, res) => {
    const url = new URL(req.url!, "http://x");
    const p = url.pathname.replace(/^\/api\/v3/, "");
    if (!req.headers["x-cg-pro-api-key"]) return json(res, { error: "missing key" }, 401);

    if (p === "/simple/supported_vs_currencies") return json(res, Object.keys(FX));
    if (p === "/simple/price") {
      const ids = url.searchParams.get("ids")!.split(",");
      const vs = url.searchParams.get("vs_currencies")!.split(",");
      return json(res, Object.fromEntries(ids.filter((i) => USD[i]).map((i) => [i, Object.fromEntries(vs.map((v) => [v, USD[i] * FX[v]]))])));
    }
    if (p === "/exchange_rates") {
      return json(res, { rates: Object.fromEntries(Object.entries(FX).map(([k, v]) => [k, { value: USD.bitcoin * v }])) });
    }
    let m = p.match(/^\/coins\/([^/]+)\/market_chart\/range$/);
    if (m) {
      const id = m[1], vs = url.searchParams.get("vs_currency")!;
      const from = Number(url.searchParams.get("from")), to = Number(url.searchParams.get("to"));
      const pts: [number, number][] = [];
      const n = 48;
      for (let i = 0; i <= n; i++) {
        const t = from + ((to - from) * i) / n;
        pts.push([t * 1000, USD[id] * FX[vs] * (0.96 + 0.04 * (i / n) + 0.01 * Math.sin(i))]);
      }
      return json(res, { prices: pts });
    }
    m = p.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)\/info$/);
    if (m) {
      const good = m[1] === BONK;
      if (m[1] !== BONK && m[1] !== RUG) return json(res, { errors: [{ status: "404" }] }, 404);
      return json(res, {
        data: {
          id: `solana_${m[1]}`,
          attributes: {
            name: good ? "Bonk" : "Rug Token",
            symbol: good ? "BONK" : "RUG",
            image_url: null,
            gt_score: good ? 82 : 12,
            mint_authority: good ? "no" : "yes",
            freeze_authority: good ? "no" : "yes",
            holders: { count: 900000, distribution_percentage: { top_10: good ? "34.1" : "91.2" } },
          },
        },
      });
    }
    m = p.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)$/);
    if (m) {
      const good = m[1] === BONK;
      if (m[1] !== BONK && m[1] !== RUG) return json(res, { errors: [{ status: "404" }] }, 404);
      return json(res, {
        data: { id: `solana_${m[1]}`, attributes: { address: m[1], name: good ? "Bonk" : "Rug Token", symbol: good ? "BONK" : "RUG", price_usd: good ? "0.0000231" : "0.001", total_reserve_in_usd: good ? "5200000" : "900" } },
        included: [
          { id: "solana_pool1", type: "pool", attributes: { address: good ? "BonkPool111111111111111111111111111111111111" : "RugPool1111111111111111111111111111111111111", name: "X / SOL", reserve_in_usd: good ? "5200000" : "900", pool_created_at: good ? "2023-01-01T00:00:00Z" : new Date().toISOString() } },
        ],
      });
    }
    m = p.match(/^\/onchain\/networks\/solana\/pools\/([^/]+)\/ohlcv\/(day|hour)$/);
    if (m) {
      const now = Math.floor(Date.now() / 1000);
      const step = m[2] === "hour" ? 3600 : 86400;
      const list = Array.from({ length: 30 }, (_, i) => {
        const t = now - i * step;
        const c = 0.0000231 * (1 - i * 0.004);
        return [t, c, c, c, c, 1000];
      });
      return json(res, { data: { attributes: { ohlcv_list: list } } });
    }
    json(res, { error: `mock has no route for ${p}` }, 404);
  });
  return new Promise<() => void>((resolve) => server.listen(port, () => resolve(() => server.close())));
}

export const MOCK_TOKENS = { BONK, RUG };
