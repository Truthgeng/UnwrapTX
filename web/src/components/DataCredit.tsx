// Attribution placed next to the data it covers, per Coingecko's attribution
// guide: price data credits Coingecko, on-chain pool data credits GeckoTerminal.
const UTM = "utm_source=unwrap&utm_medium=referral";

export default function DataCredit({ kind = "price", className = "" }: { kind?: "price" | "onchain" | "both"; className?: string }) {
  const cg = (
    <a href={`https://www.coingecko.com/en/api?${UTM}`} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[var(--color-ink)]">
      Coingecko
    </a>
  );
  const gt = (
    <a href={`https://www.geckoterminal.com/?${UTM}`} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[var(--color-ink)]">
      GeckoTerminal
    </a>
  );
  return (
    <p className={`text-xs text-[var(--color-dim)] ${className}`}>
      {kind === "price" && <>Data provided by {cg}</>}
      {kind === "onchain" && <>On-chain data provided by {gt}</>}
      {kind === "both" && <>Data provided by {cg}. On-chain data provided by {gt}</>}
    </p>
  );
}
