// Films the live Unwrap site for the demo video, scene by scene, using
// Chrome's screencast (JPEG frames with timestamps), and takes the README
// screenshots. Each scene becomes a constant 30 fps H.264 clip.
//   node record.mjs <outdir>
import { chromium, devices } from "playwright";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const APP = process.env.APP || "https://unwraptx.vercel.app";
const OUT = process.argv[2] || "out";
const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const USDT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"; // has a freeze authority, so it is blocked
mkdirSync(join(OUT, "clips"), { recursive: true });
mkdirSync(join(OUT, "shots"), { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A visible cursor and tap ring, since headless Chrome draws none.
const CURSOR = `
(() => {
  if (window.__cursor) return; window.__cursor = 1;
  const add = () => {
    const c = document.createElement('div');
    c.id = '__cur';
    c.style.cssText = 'position:fixed;left:-50px;top:-50px;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px)';
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l14 9-6.5 1.2L14 19l-3 1.4-3.4-6.8L3 18z" fill="#020817" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    const st = document.createElement('style');
    st.textContent = '::-webkit-scrollbar{display:none} html{scrollbar-width:none} @keyframes __tap{from{transform:translate(-50%,-50%) scale(.3);opacity:.7}to{transform:translate(-50%,-50%) scale(1.6);opacity:0}}';
    document.documentElement.appendChild(st);
    addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', (e) => {
      const r = document.createElement('div');
      r.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;width:44px;height:44px;border-radius:99px;border:3px solid #4BCC00;z-index:2147483646;pointer-events:none;animation:__tap .5s ease-out forwards';
      document.documentElement.appendChild(r); setTimeout(() => r.remove(), 600);
    }, true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', add); else add();
})();`;

async function newPage(ctx) {
  const p = await ctx.newPage();
  await p.addInitScript(CURSOR);
  p.on("pageerror", (e) => log("pageerror", e.message));
  return p;
}

const mouseAt = new WeakMap();
async function moveTo(p, x, y, steps = 22) {
  const from = mouseAt.get(p) || { x: x - 200, y: y + 120 };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await p.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await sleep(14);
  }
  mouseAt.set(p, { x, y });
}
async function ensureVisible(p, loc) {
  const vh = p.viewportSize().height;
  const r = await loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, abs: b.top + scrollY }; });
  if (r.top < 90 || r.bottom > vh - 30) await smoothScroll(p, Math.max(0, r.abs - vh * 0.4), 700);
}
async function click(p, loc, pause = 250) {
  await ensureVisible(p, loc);
  const b = await loc.boundingBox();
  await moveTo(p, b.x + b.width / 2, b.y + b.height / 2);
  await sleep(pause);
  await p.mouse.down(); await sleep(70); await p.mouse.up();
}
async function tap(p, loc) {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await sleep(200);
  await p.mouse.down(); await sleep(60); await p.mouse.up();
}
async function type(loc, text) {
  await loc.fill("");
  await loc.pressSequentially(text, { delay: 70 });
}
async function smoothScroll(p, toY, ms = 1400) {
  await p.evaluate(async ([toY, ms]) => {
    const from = scrollY, start = performance.now();
    await new Promise((res) => {
      const f = (t) => { const k = Math.min(1, (t - start) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo(0, from + (toY - from) * e); k < 1 ? requestAnimationFrame(f) : res(); };
      requestAnimationFrame(f);
    });
  }, [toY, ms]);
}
async function scrollToEl(p, loc, offset = 90, ms = 1400) {
  const y = await loc.evaluate((el, off) => el.getBoundingClientRect().top + scrollY - off, offset);
  await smoothScroll(p, Math.max(0, y), ms);
}

// Record a scene with the CDP screencast and encode it to a 30 fps clip.
async function film(p, name, size, fn) {
  const dir = join(OUT, "frames", name);
  mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p);
  const frames = [];
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    frames.push({ t: metadata.timestamp, data });
    try { await cdp.send("Page.screencastFrameAck", { sessionId }); } catch {}
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: size.w, maxHeight: size.h, everyNthFrame: 1 });
  const t0 = Date.now() / 1000;
  await fn();
  await sleep(400);
  const t1 = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await cdp.detach();
  if (!frames.length) throw new Error("no frames for " + name);
  let list = "";
  frames.forEach((f, i) => {
    const file = `f${String(i).padStart(5, "0")}.jpg`;
    writeFileSync(join(dir, file), Buffer.from(f.data, "base64"));
    const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(f.t + 0.1, t1);
    list += `file '${file}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
  });
  list += `file 'f${String(frames.length - 1).padStart(5, "0")}.jpg'\n`;
  writeFileSync(join(dir, "list.txt"), list);
  const out = join(OUT, "clips", `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"),
    "-vf", `fps=30,scale=${size.w}:${size.h}:force_original_aspect_ratio=decrease,pad=${size.w}:${size.h}:(ow-iw)/2:(oh-ih)/2:color=0xFBF9F7,format=yuv420p`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", out]);
  rmSync(dir, { recursive: true, force: true });
  log("clip", name, frames.length, "frames");
}

const DESK = { w: 1920, h: 1080 };
const PHONE = { w: 1170, h: 2532 };

const browser = await chromium.launch();
try {
  const desk = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3 });
  const d = await newPage(desk);

  // 1. Home
  await d.goto(APP, { waitUntil: "networkidle" });
  await sleep(1500);
  await d.screenshot({ path: join(OUT, "shots", "home.png") });
  await film(d, "01-home", DESK, async () => {
    await moveTo(d, 900, 520);
    await sleep(2200);
    await scrollToEl(d, d.getByText("Wrap it now. It opens on Christmas morning."), 160, 1800);
    await sleep(3200);
    await scrollToEl(d, d.getByText("Today's gift prices"), 120, 1800);
    await sleep(3000);
  });

  // 2. Send a Christmas gift with the demo wallet
  await d.goto(APP + "/send", { waitUntil: "networkidle" });
  await d.getByText("Digital gold").first().waitFor();
  await sleep(800);
  let xmasLink = "";
  await film(d, "02-send", DESK, async () => {
    await sleep(1200);
    await click(d, d.getByRole("button", { name: /Digital gold/ }));
    await sleep(900);
    await click(d, d.getByRole("button", { name: "Next" }));
    await sleep(700);
    await click(d, d.getByLabel("Amount"));
    await type(d.getByLabel("Amount"), "5000");
    await d.getByText("Mainnet preview").waitFor({ timeout: 20000 });
    await sleep(3800);
    await click(d, d.getByRole("button", { name: "Next" }));
    await sleep(800);
    await click(d, d.getByPlaceholder("Your name"));
    await type(d.getByPlaceholder("Your name"), "Truth");
    await click(d, d.locator("textarea"));
    await type(d.locator("textarea"), "Merry Christmas. Don't spend it, watch it grow.");
    await sleep(600);
    await click(d, d.getByText("Christmas morning", { exact: true }));
    await sleep(700);
    await click(d, d.getByRole("button", { name: "Next" }));
    await sleep(1200);
    await click(d, d.getByRole("button", { name: "Use a demo wallet" }));
    await d.getByText(/Sending from your demo wallet \(0\.[1-9]/).waitFor({ timeout: 40000 });
    await sleep(2200);
    await click(d, d.getByRole("button", { name: "Wrap and send" }));
    await d.getByText("Your gift is wrapped").waitFor({ timeout: 60000 });
    await sleep(3500);
    xmasLink = (await d.locator("div.font-mono").first().innerText()).trim();
  });
  log("xmas gift", xmasLink.slice(0, 70));

  // README shot of the amount step with the mainnet preview.
  await d.goto(APP + "/send", { waitUntil: "networkidle" });
  await d.getByText("Digital gold").first().click();
  await d.getByRole("button", { name: "Next" }).click();
  await d.getByLabel("Amount").fill("5000");
  await d.getByText("Mainnet preview").waitFor({ timeout: 20000 });
  await sleep(800);
  await d.screenshot({ path: join(OUT, "shots", "send.png") });

  // An open-now gift for the unwrap scene (sent off camera, small so the demo wallet covers it).
  await d.getByLabel("Amount").fill("1500");
  await sleep(500);
  await d.getByRole("button", { name: "Next" }).click();
  await d.getByPlaceholder("Your name").fill("Truth");
  await d.getByText("Open now", { exact: true }).click();
  await d.getByRole("button", { name: "Next" }).click();
  await d.getByRole("button", { name: "Wrap and send" }).click();
  await d.getByText("Your gift is wrapped").waitFor({ timeout: 60000 });
  const openLink = (await d.locator("div.font-mono").first().innerText()).trim();
  log("open gift", openLink.slice(0, 70));

  // 3. Recipient on a phone: the locked Christmas gift
  const phone = await browser.newContext({ ...devices["iPhone 13"] });
  const m = await newPage(phone);
  await m.goto(xmasLink, { waitUntil: "networkidle" });
  await sleep(1500);
  await film(m, "03-locked", PHONE, async () => {
    await sleep(2500);
    await scrollToEl(m, m.getByText("Locked on Solana"), 60, 1600);
    await sleep(4000);
  });

  // 4. Unwrap and claim with no SOL
  await m.goto(openLink, { waitUntil: "networkidle" });
  await m.getByRole("button", { name: "Unwrap it" }).waitFor();
  await sleep(1000);
  await film(m, "04-unwrap", PHONE, async () => {
    await sleep(1800);
    await tap(m, m.getByRole("button", { name: "Unwrap it" }));
    await sleep(5200);
    await scrollToEl(m, m.getByText("Worth today"), 150, 1600).catch(() => {});
    await sleep(2500);
  });
  await film(m, "05-claim", PHONE, async () => {
    await scrollToEl(m, m.getByRole("button", { name: "Claim to a wallet" }), 200, 1200);
    await sleep(800);
    await tap(m, m.getByRole("button", { name: "Claim to a wallet" }));
    await sleep(1200);
    await tap(m, m.getByRole("button", { name: "use a demo wallet" }));
    await sleep(2500);
    await tap(m, m.getByRole("button", { name: "Claim my gift" }));
    await m.getByText("Claimed", { exact: true }).waitFor({ timeout: 60000 });
    await sleep(800);
    await scrollToEl(m, m.getByText("Claimed", { exact: true }), 220, 900);
    await sleep(3200);
  });

  // README shot of the gift story on a laptop.
  const viewer = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const v = await viewer.newPage();
  await v.goto(openLink, { waitUntil: "networkidle" });
  await v.getByRole("button", { name: "Unwrap it" }).click();
  await sleep(6000);
  await v.screenshot({ path: join(OUT, "shots", "gift.png") });

  // 6. Dashboard
  await d.goto(APP + "/gifts", { waitUntil: "networkidle" });
  await d.getByText("Gifts you sent").waitFor();
  await sleep(3500);
  await d.screenshot({ path: join(OUT, "shots", "dashboard.png") });
  await film(d, "06-dashboard", DESK, async () => {
    await moveTo(d, 700, 300);
    await sleep(2500);
    await scrollToEl(d, d.getByRole("tab", { name: /Sent/ }), 140, 1500);
    await sleep(2500);
    await click(d, d.getByRole("button", { name: "Demo wallet menu" }));
    await sleep(2600);
    await d.keyboard.press("Escape");
    await sleep(600);
  });

  // 7. Any Solana token, checked first
  await d.goto(APP + "/send", { waitUntil: "networkidle" });
  await d.getByText("Or any Solana token").waitFor();
  const input = d.getByPlaceholder("Paste a Solana token address");
  await film(d, "07-token-check", DESK, async () => {
    await scrollToEl(d, d.getByText("Or any Solana token"), 140, 1300);
    await sleep(700);
    await click(d, input);
    await type(input, BONK);
    await click(d, d.getByRole("button", { name: /Check/ }).last());
    await d.getByText(/passed/).waitFor({ timeout: 30000 });
    await sleep(800);
    await scrollToEl(d, d.getByText(/passed/), 420, 900);
    await sleep(3800);
    await scrollToEl(d, d.getByText("Or any Solana token"), 140, 900);
    await click(d, input);
    await type(input, USDT);
    await click(d, d.getByRole("button", { name: /Check/ }).last());
    await d.getByText(/cannot be wrapped/).waitFor({ timeout: 30000 });
    await sleep(800);
    await scrollToEl(d, d.getByText(/cannot be wrapped/), 420, 900);
    await sleep(3800);
  });

  writeFileSync(join(OUT, "links.txt"), `${xmasLink}\n${openLink}\n`);
  log("done");
} finally {
  await browser.close();
}
