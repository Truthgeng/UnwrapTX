"use client";

import { useEffect, useRef, useState } from "react";
import { themeByKey } from "@/lib/packs";

// A share image made in the browser: "My Christmas gift grew +12%".
export default function ShareCard({ from, assetName, change, valueNow, theme }: { from: string; assetName: string; change: number; valueNow: string; theme: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const label = themeByKey(theme).label;
  const headline = change >= 0 ? `My ${label.toLowerCase()} gift grew ${(change * 100).toFixed(1)}%` : `My ${label.toLowerCase()} gift`;

  useEffect(() => {
    const c = ref.current!;
    const W = 1200, H = 630;
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#0a0a0b";
    ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createRadialGradient(260, 140, 0, 260, 140, 520);
    g1.addColorStop(0, "rgba(233,185,73,0.35)");
    g1.addColorStop(1, "rgba(233,185,73,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(1000, 520, 0, 1000, 520, 480);
    g2.addColorStop(0, "rgba(212,64,90,0.28)");
    g2.addColorStop(1, "rgba(212,64,90,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(244,241,234,0.6)";
    ctx.font = "600 30px Inter, system-ui, sans-serif";
    ctx.fillText(`From ${from} · ${assetName}`, 80, 130);
    ctx.fillStyle = "#f4f1ea";
    ctx.font = "800 76px Inter, system-ui, sans-serif";
    wrap(ctx, headline, 80, 240, 1000, 86);
    ctx.fillStyle = "#f6d98b";
    ctx.font = "800 64px Inter, system-ui, sans-serif";
    ctx.fillText(`Worth ${valueNow} today`, 80, 460);
    ctx.fillStyle = "rgba(244,241,234,0.5)";
    ctx.font = "500 26px Inter, system-ui, sans-serif";
    ctx.fillText("Unwrap · gifts that grow · prices by CoinGecko", 80, 560);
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
        <button className="btn btn-gold !py-2 text-sm" onClick={share}>Share image</button>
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
