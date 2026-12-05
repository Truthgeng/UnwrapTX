import Tree from "./Tree";

export default function Footer() {
  return (
    <footer className="mx-auto mt-24 max-w-[1240px] px-4 pb-10 md:px-6">
      <div aria-hidden className="flex items-end justify-center gap-2 pb-1">
        <Tree size={20} delay={0.4} />
        <Tree size={30} delay={1.6} />
        <Tree size={44} />
        <Tree size={30} delay={0.9} />
        <Tree size={20} delay={2.2} />
      </div>
      <div className="flex flex-col gap-3 border-t border-[var(--color-line)] pt-6 -mt-px text-xs leading-relaxed text-[var(--color-dim)] md:flex-row md:items-start md:justify-between">
        <p className="max-w-xl">
          Devnet demo: gifts are test tokens pegged to the real asset&apos;s price. Prices and charts:{" "}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-[var(--color-mute)] underline underline-offset-2">
            data provided by CoinGecko
          </a>
          . Growth figures and safety verdicts are Unwrap&apos;s own calculations. Not financial advice.
        </p>
        <p className="md:text-right">Built for Long Tail, a Coingecko API x Superteam hackathon on Solana.<br />Unwrap is independent and not affiliated with Coingecko or the Solana Foundation.</p>
      </div>
    </footer>
  );
}
