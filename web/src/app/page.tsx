import Link from "next/link";
import HeroCanvas from "@/components/HeroCanvas";
import LivePacks from "@/components/LivePacks";

export default function Home() {
  return (
    <>
      <section className="relative mx-auto flex max-w-[1240px] flex-col px-4 pt-28 md:min-h-[100dvh] md:px-6 md:pt-36">
        <div className="max-w-3xl rise">
          <h1 className="text-[44px] font-extrabold leading-[0.98] tracking-[-0.035em] sm:text-6xl md:text-[84px]">
            Give a gift that grows.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--color-mute)] md:text-xl">
            Gift Bitcoin, gold or a slice of Apple, priced in naira. It stays wrapped until the day you pick, then shows
            what it grew to.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/send" className="btn btn-gold">
              Send a Christmas gift
            </Link>
            <a href="#how" className="btn btn-ghost">
              How it works
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 text-sm">
            <li className="chip">Live prices from Coingecko</li>
            <li className="chip">Locked by a Solana program</li>
            <li className="chip">Recipient needs no wallet to open</li>
          </ul>
        </div>

        {/* Animation lives in its own band so it never sits under the headline. */}
        <div className="relative mt-auto pb-6 pt-10">
          <div className="glass relative h-[240px] overflow-hidden md:h-[280px]">
            <HeroCanvas />
            <span className="chip absolute bottom-3 right-3 bg-black/40">Sample gift</span>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-[1240px] px-4 py-16 md:px-6">
        <h2 className="max-w-3xl text-3xl font-bold tracking-tight md:text-5xl">Wrap it today. It opens on the day.</h2>
        <p className="mt-3 max-w-2xl text-[var(--color-mute)]">
          Money given at Christmas is usually spent by January. Unwrap turns it into an asset the person keeps, with a page
          that shows how it has grown every time they open it.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
          <Panel className="md:col-span-3" title="Pick a gift people understand" body="Bitcoin, tokenized gold, Apple stock, the S&P 500, SOL or dollars. Type the amount in your own currency." />
          <Panel className="md:col-span-3" title="It stays wrapped until the day" body="An escrow program on Solana holds the gift. Christmas morning by default, or any date you pick. Open-now works too." />
          <Panel className="md:col-span-2" title="Unwrap shows the story" body="Value when you sent it, value today, and the chart in between, all from Coingecko." />
          <Panel className="md:col-span-2" title="No wallet, no SOL needed" body="Keep it in the gift link, or claim it to any Solana wallet. Unwrap pays the network fee." />
          <Panel className="md:col-span-2" title="Any token, checked first" body="Paste a Solana token and Unwrap checks liquidity, mint and freeze rights and holders before it can be wrapped." />
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-8 md:px-6">
        <div className="glass p-5 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Today&apos;s gift prices</h2>
              <p className="text-sm text-[var(--color-mute)]">Live from Coingecko, in your currency.</p>
            </div>
            <Link href="/send" className="btn btn-gold">
              Wrap one
            </Link>
          </div>
          <LivePacks />
        </div>
      </section>
    </>
  );
}

function Panel({ title, body, className = "" }: { title: string; body: string; className?: string }) {
  return (
    <div className={`glass p-6 ${className}`}>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-mute)]">{body}</p>
    </div>
  );
}
