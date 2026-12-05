"use client";

import { useEffect, useRef, useState } from "react";
import { themeByKey } from "@/lib/packs";

// A share image made in the browser: "My Christmas gift grew +12%".
export default function ShareCard({ from, assetName, change, valueNow, theme }: { from: string; assetName: string; change: number; valueNow: string; theme: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const label = themeByKey(theme).label;
  const kind = ({ christmas: "Christmas gift", birthday: "birthday gift", newyear: "New Year gift", thanks: "thank-you gift" } as Record<string, string>)[theme] ?? "gift";
  void label;
  // Only claim growth once it shows at one decimal place.
  const headline = change >= 0.0005 ? `My ${kind} grew ${(change * 100).toFixed(1)}%` : `My ${kind}`;

  useEffect(() => {
    const c = ref.current!;
    const W = 1200, H = 630;
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#0d0c11";
    ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createRadialGradient(260, 140, 0, 260, 140, 520);
    g1.addColorStop(0, "rgba(75,204,0,0.38)");
    g1.addColorStop(1, "rgba(75,204,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(1000, 520, 0, 1000, 520, 480);
    g2.addColorStop(0, "rgba(202,159,245,0.36)");
    g2.addColorStop(1, "rgba(202,159,245,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "500 28px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText(`From ${from} · ${assetName}`, 80, 130);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 76px Inter, system-ui, sans-serif";
    wrap(ctx, headline, 80, 240, 1000, 86);
    ctx.fillStyle = "#a6ef5f";
    ctx.font = "800 64px Inter, system-ui, sans-serif";
    ctx.fillText(`Worth ${valueNow} today`, 80, 460);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "500 24px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText("Unwrap · locked on Solana · data by CoinGecko", 80, 560);
    setUrl(c.toDataURL("image/png"));
  }, [from, assetName, headline, valueNow]);

  async function share() {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], "unwrap-gift.png", { type: "image/png" });
    const text = `${headline}. Sent with Unwrap.`;
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text }).catch(() => {});
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = "unwrap-gift.png";
      a.click();
    }
  }

  return (
    <div className="glass p-5">
      <h2 className="font-semibold">Share it</h2>
      <canvas ref={ref} className="mt-3 w-full rounded-xl border border-[var(--color-line)]" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-gecko !py-2 text-sm" onClick={share}>Share image</button>
        <a
          className="btn btn-ghost !py-2 text-sm"
          target="_blank"
          rel="noreferrer"
          href={`https://x.com/intent/post?text=${encodeURIComponent(`${headline}. Gifts that grow, on Solana. @coingecko_api @superteam`)}`}
        >
          Post on X
        </a>
      </div>
      <p className="mt-2 text-xs text-[var(--color-dim)]">The image never shows the gift link.</p>
    </div>
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  ctx.fillText(line, x, y);
}
