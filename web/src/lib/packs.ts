// The gift catalog. Each pack is one asset tracked by Coingecko.
// On devnet every pack is a test token Unwrap mints, pegged to the real
// asset's Coingecko price at the moment the gift is sent.

export type Pack = {
  key: string;
  cgId: string; // Coingecko coin id
  name: string;
  symbol: string;
  line: string;
  kind: "crypto" | "stock" | "commodity" | "cash";
};

export const PACKS: Pack[] = [
  { key: "btc", cgId: "bitcoin", name: "A bit of Bitcoin", symbol: "BTC", line: "The gift people already ask about.", kind: "crypto" },
  { key: "gold", cgId: "gold-xstock", name: "Digital gold", symbol: "GLDx", line: "Tracks SPDR Gold Shares, the largest gold fund.", kind: "commodity" },
  { key: "aapl", cgId: "apple-xstock", name: "A slice of Apple", symbol: "AAPLx", line: "Tokenized Apple stock, priced like the share.", kind: "stock" },
  { key: "spy", cgId: "sp500-xstock", name: "The whole US market", symbol: "SPYx", line: "Tracks the S&P 500: 500 companies in one gift.", kind: "stock" },
  { key: "sol", cgId: "solana", name: "Solana", symbol: "SOL", line: "The coin this whole app runs on.", kind: "crypto" },
  { key: "usd", cgId: "usd-coin", name: "Dollars", symbol: "USDC", line: "Holds its dollar value. In naira, it moves with the rate.", kind: "cash" },
];

export const packByKey = (key: string) => PACKS.find((p) => p.key === key);

// An asset reference is either "pack:<key>" or "token:<mainnet mint address>".
export type AssetRef = string;

export function parseAsset(ref: string): { type: "pack"; pack: Pack } | { type: "token"; address: string } | null {
  if (ref.startsWith("pack:")) {
    const pack = packByKey(ref.slice(5));
    return pack ? { type: "pack", pack } : null;
  }
  if (ref.startsWith("token:")) {
    const address = ref.slice(6);
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address) ? { type: "token", address } : null;
  }
  return null;
}

export const CURRENCIES: { code: string; label: string; symbol: string }[] = [
  { code: "ngn", label: "Naira", symbol: "₦" },
  { code: "usd", label: "US dollar", symbol: "$" },
  { code: "ghs", label: "Cedi", symbol: "GH₵" },
  { code: "kes", label: "Shilling", symbol: "KSh" },
  { code: "zar", label: "Rand", symbol: "R" },
  { code: "gbp", label: "Pound", symbol: "£" },
  { code: "eur", label: "Euro", symbol: "€" },
];

export const currencySymbol = (code: string) => CURRENCIES.find((c) => c.code === code)?.symbol ?? code.toUpperCase() + " ";

export const THEMES = [
  { key: "christmas", label: "Christmas", greeting: "Merry Christmas" },
  { key: "birthday", label: "Birthday", greeting: "Happy birthday" },
  { key: "newyear", label: "New Year", greeting: "Happy New Year" },
  { key: "thanks", label: "Thank you", greeting: "Thank you" },
  { key: "just", label: "Just because", greeting: "A gift for you" },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];
export const themeByKey = (key: string) => THEMES.find((t) => t.key === key) ?? THEMES[0];

// Gift limits in US dollars, to keep devnet demo amounts sane.
export const MIN_GIFT_USD = 1;
export const MAX_GIFT_USD = 1000;

// Test tokens use 9 decimals.
export const TEST_DECIMALS = 9;
