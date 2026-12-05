import Link from "next/link";
import DataCredit from "@/components/DataCredit";
import HeroCanvas from "@/components/HeroCanvas";
import LivePacks from "@/components/LivePacks";
import Tree from "@/components/Tree";
import ChristmasBand from "@/components/ChristmasBand";

export default function Home() {
  return (
    <>
      <section className="relative mx-auto max-w-[1240px] px-4 pt-28 md:px-6 md:pt-36">
        <div className="rise text-center">
          <div className="mono mx-auto mb-6 flex w-fit items-end gap-2 text-xs text-[var(--color-mute)]">
            <Tree size={22} className="hidden sm:block" />
            <span className="chip chip-gecko">Prices from Coingecko data</span>
            <span className="chip chip-sol">Runs on Solana</span>
            <Tree size={22} delay={1.3} className="hidden sm:block" />
          </div>
          <h1 className="mx-auto max-w-4xl text-[46px] font-black leading-[0.95] tracking-[-0.045em] text-[var(--color-ink)] sm:text-7xl md:text-[92px]">
            Give a gift that grows.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-mute)] md:text-xl">
            Gift Bitcoin, gold or a slice of Apple, priced in naira. It stays wrapped until the day you pick, then shows what
            it grew to.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/send" className="btn btn-gecko">
              Send a Christmas gift
            </Link>
            <a href="#how" className="btn btn-ghost">
              How it works
            </a>
          </div>
        </div>

        {/* Hero visual with Long Tail-style annotations. Text and animation keep separate zones. */}
        <div className="relative mx-auto mt-14 grid max-w-[1100px] grid-cols-1 items-center gap-6 lg:grid-cols-[190px_1fr_190px]">
          <div className="mono hidden flex-col gap-24 text-right text-sm leading-snug text-[var(--color-ink)] lg:flex">
            <Note side="left" top="21,000+ coins" bottom="priced by Coingecko" />
            <Note side="left" top="Your gift" bottom="in your currency" />
          </div>
          <div className="chain h-[250px] overflow-hidden md:h-[300px]">
            <HeroCanvas />
            <span className="chip mono absolute bottom-3 right-3 !border-white/15 !bg-white/10 !text-white/80">Sample gift</span>
          </div>
          <div className="mono hidden flex-col gap-24 text-sm leading-snug text-[var(--color-ink)] lg:flex">
            <Note side="right" top="Locked by a" bottom="Solana program" />
            <Note side="right" top="Opens on" bottom="the day you pick" />
          </div>
        </div>

        <div className="mx-auto mt-10 grid max-w-[1000px] grid-cols-1 items-stretch gap-3 sm:grid-cols-3">
          <Fact label="Gift packs" value="6 + any token" />
          <div className="prize relative flex flex-col items-center justify-center overflow-hidden px-6 py-5 text-center">
            <Tree size={26} className="absolute bottom-2 left-3 opacity-90" />
            <Tree size={20} delay={1.4} className="absolute bottom-2 right-3 opacity-90" />
            <span className="mono text-sm">Opens by default</span>
            <span className="mono text-3xl font-semibold tracking-tight md:text-4xl">25 Dec, 00:00</span>
          </div>
          <Fact label="Wallet needed to open" value="None" />
        </div>
      </section>

      <ChristmasBand />

      <section id="how" className="mx-auto max-w-[1240px] px-4 pb-16 pt-24 md:px-6">
        <p className="mono text-sm text-[var(--color-mute)]">How it works</p>
        <h2 className="mt-2 max-w-3xl text-3xl font-black tracking-[-0.03em] md:text-5xl">Wrap it today. It opens on the day.</h2>
        <p className="mt-3 max-w-2xl text-[var(--color-mute)]">
          Money given at Christmas is usually spent by January. Unwrap turns it into an asset the person keeps, with a page
          that shows how it has grown every time they open it.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
          <Panel className="md:col-span-3" tag="Coingecko" title="Pick a gift people understand" body="Bitcoin, tokenized gold, Apple stock, the S&P 500, SOL or dollars. Type the amount in your own currency and Coingecko prices it live." />
          <Panel className="md:col-span-3" tag="Solana" night title="It stays wrapped until the day" body="An escrow program on Solana holds the gift. Christmas morning by default, or any date you pick. Open-now works too." />
          <Panel className="md:col-span-2" tag="Coingecko" title="Unwrap shows the story" body="Value when you sent it, value today, and the chart in between." />
          <Panel className="md:col-span-2" tag="Solana" night title="No wallet, no SOL needed" body="Keep it in the gift link, or claim it to any Solana wallet. Unwrap pays the network fee." />
          <Panel className="md:col-span-2" tag="Coingecko" title="Any token, checked first" body="Paste a Solana token and Unwrap checks liquidity, mint and freeze rights and holders before it can be wrapped." />
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-8 md:px-6">
        <div className="glass p-5 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-[-0.02em]">Today&apos;s gift prices</h2>
              <p className="mono text-sm text-[var(--color-mute)]">Live from Coingecko, in your currency.</p>
            </div>
            <Link href="/send" className="btn btn-gecko">
              Wrap one
            </Link>
          </div>
          <LivePacks />
          <DataCredit className="mt-4" />
        </div>
      </section>
    </>
  );
}

function Note({ top, bottom, side }: { top: string; bottom: string; side: "left" | "right" }) {
  return (
    <div className={`relative ${side === "left" ? "pr-14" : "pl-14"}`}>
      <span aria-hidden className={`absolute top-1/2 h-px w-10 bg-[#cbd5e1] ${side === "left" ? "right-0" : "left-0"}`} />
      <div>{top}</div>
      <div>{bottom}</div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-5 text-center">
      <span className="mono text-sm text-[var(--color-mute)]">{label}</span>
      <span className="mono text-2xl font-semibold tracking-tight md:text-3xl">{value}</span>
    </div>
  );
}

function Panel({ title, body, tag, night = false, className = "" }: { title: string; body: string; tag: string; night?: boolean; className?: string }) {
  return (
    <div className={`${night ? "chain" : "glass"} p-6 ${className}`}>
      <span className={`chip mono ${night ? "chip-sol !bg-white/10" : "chip-gecko"}`}>{tag}</span>
      <h3 className="mt-4 text-lg font-bold">{title}</h3>
      <p className={`mt-2 text-sm leading-relaxed ${night ? "text-white/65" : "text-[var(--color-mute)]"}`}>{body}</p>
    </div>
  );
}
