// The burst when a gift is unwrapped: confetti, glitter and gold star
// sparkles thrown up from the box, falling back with a little flutter.
// Draws on a temporary full-screen canvas and removes itself when done.
const COLORS = ["#FF3A33", "#FAD84B", "#4BCC00", "#A6EF5F", "#FFFFFF", "#FFD86B", "#CA9FF5"];

type P = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; color: string; kind: 0 | 1 | 2; life: number; tw: number };

export function celebrate(from?: Element | null) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "60" });
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  // Mounted in a layer the layout renders, so React re-renders never drop it.
  (document.getElementById("fx-layer") ?? document.body).appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);

  const r = from?.getBoundingClientRect();
  const ox = r ? r.left + r.width / 2 : innerWidth / 2;
  const oy = r ? r.top + r.height * 0.45 : innerHeight / 2;
  const scale = Math.min(1.2, Math.max(0.8, innerWidth / 900));
  // How high the fountain can rise before it falls back, so it stays on screen.
  const headroom = Math.max(160, Math.min(oy - 40, 420));
  const ps: P[] = [];
  const add = (p: Omit<P, "rot" | "vr" | "life" | "tw">) =>
    ps.push({ ...p, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35, life: 1, tw: Math.random() * 6 });

  const maxVx = Math.max(2.5, innerWidth / 2 / 55);
  // Wave 1: a fountain thrown up out of the box.
  const n = Math.round(150 * scale);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.7;
    const peak = headroom * (0.45 + Math.random() * 0.55);
    const sp = Math.sqrt(2 * 0.32 * peak) / Math.max(0.35, Math.abs(Math.sin(a)));
    const kind = (i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0) as 0 | 1 | 2; // 0 confetti, 1 glitter, 2 star
    add({
      x: ox + (Math.random() - 0.5) * 50,
      y: oy + (Math.random() - 0.5) * 20,
      // Keep the sideways spread within the screen, phones included.
      vx: Math.max(-maxVx, Math.min(maxVx, Math.cos(a) * Math.min(sp, 14))),
      vy: Math.sin(a) * Math.min(sp, 14),
      size: kind === 0 ? 6 + Math.random() * 6 : kind === 1 ? 1.8 + Math.random() * 2.2 : 6 + Math.random() * 6,
      color: kind === 2 ? "#FAD84B" : COLORS[(Math.random() * COLORS.length) | 0],
      kind,
    });
  }
  // Wave 2: glitter and stars drifting down across the whole screen.
  const m = Math.round(110 * scale);
  for (let i = 0; i < m; i++) {
    const kind = (i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 0) as 0 | 1 | 2;
    add({
      x: Math.random() * innerWidth,
      y: innerHeight * 0.25 - Math.random() * innerHeight * 0.9,
      vx: (Math.random() - 0.5) * 1.2,
      vy: 1.5 + Math.random() * 2,
      size: kind === 0 ? 5 + Math.random() * 5 : kind === 1 ? 1.6 + Math.random() * 2 : 5 + Math.random() * 5,
      color: kind === 2 ? "#FAD84B" : COLORS[(Math.random() * COLORS.length) | 0],
      kind,
    });
  }

  const star = (x: number, y: number, s: number) => {
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const rad = k % 2 === 0 ? s : s * 0.28;
      const ang = (k * Math.PI) / 4;
      ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
  };

  const start = performance.now();
  const DURATION = 4600;
  let last = start;
  const frame = (t: number) => {
    const dt = Math.min(2, (t - last) / 16.7);
    last = t;
    const age = t - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    // A soft flash of light from the box at the start.
    if (age < 700) {
      const k = 1 - age / 700;
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 220 * scale);
      g.addColorStop(0, `rgba(250,216,75,${0.55 * k})`);
      g.addColorStop(1, "rgba(250,216,75,0)");
      ctx.fillStyle = g;
      ctx.fillRect(ox - 260, oy - 260, 520, 520);
    }

    for (const p of ps) {
      p.vy = Math.min(p.vy + 0.32 * dt, p.kind === 0 ? 3.2 : 2.6); // flutter down slowly
      p.vx *= 0.985;
      p.vy *= p.kind === 0 ? 0.985 : 0.99;
      p.x += (p.vx + (p.kind === 0 ? Math.sin(t / 220 + p.tw) * 0.8 : 0)) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life = Math.max(0, 1 - Math.max(0, age - DURATION * 0.55) / (DURATION * 0.45));
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      if (p.kind === 0) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.abs(Math.cos(t / 160 + p.tw)) * 0.8 + 0.2); // paper flipping
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else if (p.kind === 1) {
        ctx.globalAlpha = p.life * (0.5 + 0.5 * Math.abs(Math.sin(t / 90 + p.tw)));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = p.life * (0.55 + 0.45 * Math.abs(Math.sin(t / 120 + p.tw)));
        star(p.x, p.y, p.size * (0.8 + 0.3 * Math.sin(t / 150 + p.tw)));
      }
    }
    ctx.globalAlpha = 1;
    if (age < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
