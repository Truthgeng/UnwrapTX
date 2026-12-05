"use client";

import { useEffect, useRef } from "react";

// The hero shows the mechanism: a gift is sent, stays locked while its value
// moves with the real asset, then opens on the day and shows what it grew to.
// Sample numbers, labelled as such in the page.
export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0, h = 0, dpr = 1;

    // A fixed, gently rising sample path (value in naira).
    const pts: number[] = [];
    let v = 20000;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 120; i++) {
      v += (rnd() - 0.44) * 260;
      pts.push(v);
    }
    const end = pts[pts.length - 1];
    const lo = Math.min(...pts) - 400, hi = Math.max(...pts) + 400;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const LOOP = 10000;
    const fmt = (n: number) => "₦" + Math.round(n).toLocaleString("en-US");

    const draw = (t: number) => {
      const p = reduce ? 1 : Math.min(1, ((t % LOOP) / LOOP) * 1.35); // 0..1 progress of the line
      ctx.clearRect(0, 0, w, h);
      const narrow = w < 640;
      const padL = narrow ? 128 : Math.min(190, w * 0.2), padR = 28, top = narrow ? 64 : 30, bottom = h - 34;
      const X = (i: number) => padL + (i / (pts.length - 1)) * (w - padL - padR);
      const Y = (val: number) => bottom - ((val - lo) / (hi - lo)) * (bottom - top);

      // Baseline grid.
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        const y = top + (g * (bottom - top)) / 3;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      }

      // Value line, drawn up to progress.
      const n = Math.max(2, Math.floor(p * (pts.length - 1)) + 1);
      const grad = ctx.createLinearGradient(padL, 0, w - padR, 0);
      grad.addColorStop(0, "rgba(75,204,0,0.35)");
      grad.addColorStop(1, "#a6ef5f");
      ctx.beginPath();
      for (let i = 0; i < n; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, X(i), Y(pts[i]));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Soft fill under the line.
      ctx.lineTo(X(n - 1), bottom); ctx.lineTo(X(0), bottom); ctx.closePath();
      const fill = ctx.createLinearGradient(0, top, 0, bottom);
      fill.addColorStop(0, "rgba(75,204,0,0.22)");
      fill.addColorStop(1, "rgba(75,204,0,0)");
      ctx.fillStyle = fill;
      ctx.fill();

      // Open-day marker at the end of the line.
      const ox = X(pts.length - 1);
      ctx.setLineDash([4, 5]);
      const lock = ctx.createLinearGradient(0, top - 8, 0, bottom);
      lock.addColorStop(0, "#ca9ff5");
      lock.addColorStop(1, "#55e9ab");
      ctx.strokeStyle = lock;
      ctx.beginPath(); ctx.moveTo(ox, top - 8); ctx.lineTo(ox, bottom); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "500 11px 'JetBrains Mono', ui-monospace, monospace";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.textAlign = "right";
      ctx.fillText("Opens 25 Dec", ox - 8, top - 2);
      ctx.textAlign = "left";
      ctx.fillText("Sent 5 Dec", X(0), bottom + 20);

      // The traveling head.
      const hx = X(n - 1), hy = Y(pts[n - 1]);
      ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fillStyle = "#a6ef5f"; ctx.fill();

      // The gift box on the left: lid lifts once the line reaches the open day.
      const opened = p >= 1;
      const openT = reduce ? 1 : opened ? Math.min(1, ((t % LOOP) / LOOP - 1 / 1.35) / 0.12) : 0;
      const bw = narrow ? 76 : 92, bh = narrow ? 58 : 70;
      const bx = narrow ? 16 : Math.max(14, padL * 0.5 - 46), by = bottom - bh - 22;
      // Box body.
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.2;
      roundRect(ctx, bx, by + 18, bw, bh, 10); ctx.fill(); ctx.stroke();
      // Ribbon on the body.
      ctx.fillStyle = `rgba(255,58,51,${0.9 - openT * 0.55})`;
      ctx.fillRect(bx + bw / 2 - 5, by + 18, 10, bh);
      // Lid.
      ctx.save();
      ctx.translate(bx + bw / 2, by + 18);
      ctx.rotate(-0.35 * openT);
      ctx.translate(0, -26 * openT);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      roundRect(ctx, -bw / 2 - 5, -16, bw + 10, 18, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,58,51,${0.95 - openT * 0.5})`;
      ctx.fillRect(-5, -16, 10, 18);
      // Bow loops.
      if (openT < 1) {
        ctx.strokeStyle = `rgba(255,58,51,${0.95 * (1 - openT)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(-12, -22, 11, 6, -0.4, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(12, -22, 11, 6, 0.4, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      // Value readout.
      ctx.textAlign = "left";
      ctx.font = "600 12px Inter, system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      const ty = narrow ? 22 : by - 38;
      ctx.fillText(opened ? "Opened: worth today" : "Locked: value moves with gold", bx, ty);
      ctx.font = "700 22px Inter, system-ui, sans-serif";
      ctx.fillStyle = opened ? "#a6ef5f" : "#ffffff";
      ctx.fillText(fmt(opened ? end : pts[n - 1]), bx, ty + 24);
      if (opened) {
        const ch = end / pts[0] - 1;
        ctx.font = "600 12px Inter, system-ui, sans-serif";
        ctx.fillStyle = ch >= 0 ? "#4bcc00" : "#ff3a33";
        ctx.fillText(`${ch >= 0 ? "+" : ""}${(ch * 100).toFixed(1)}% since it was sent`, bx, ty + 40);
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="h-full w-full" aria-label="Sample: a gift's value rising until it opens on 25 December" role="img" />;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
