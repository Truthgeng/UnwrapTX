// Browser walk-through on the live site with the demo wallet:
// send a gift, check the dashboard, open and claim it on a phone-sized screen.
//   node tests/ui-live.mjs [outdir]
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const APP = process.env.APP || "https://unwraptx.vercel.app";
const OUT = process.argv[2] || "shots";
mkdirSync(OUT, { recursive: true });
const errors = [];
const watch = (page, tag) => {
  page.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text().slice(0, 200)}`));
};
const step = (s) => console.log("--", s);

const browser = await chromium.launch();
try {
  // Sender on a laptop.
  const a = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await a.newPage();
  watch(p, "sender");
  await p.goto(APP + "/send", { waitUntil: "networkidle" });
  await p.getByText("Digital gold").first().click();
  await p.getByRole("button", { name: "Next" }).click();
  await p.getByLabel("Amount").fill("3000");
  await p.getByRole("button", { name: "Next" }).click();
  await p.getByPlaceholder("Your name").fill("Truth");
  await p.getByText("Open now", { exact: true }).click();
  await p.getByRole("button", { name: "Next" }).click();
  await p.getByRole("button", { name: "Use a demo wallet" }).click();
  await p.getByRole("button", { name: "Wrap and send" }).waitFor({ timeout: 20000 });
  await p.waitForTimeout(9000); // demo top-up lands
  await p.screenshot({ path: `${OUT}/send-ready.png` });
  await p.getByRole("button", { name: "Wrap and send" }).click();
  await p.getByText("Your gift is wrapped").waitFor({ timeout: 60000 });
  const link = (await p.locator("div.font-mono").first().innerText()).trim();
  step("sent " + link.slice(0, 80));
  await p.screenshot({ path: `${OUT}/send-done.png` });

  await p.goto(APP + "/gifts", { waitUntil: "networkidle" });
  await p.getByText("Gifts you sent").waitFor();
  await p.waitForTimeout(4000);
  await p.screenshot({ path: `${OUT}/dashboard-1440.png`, fullPage: true });
  for (const w of [1024, 760]) {
    await p.setViewportSize({ width: w, height: 900 });
    await p.screenshot({ path: `${OUT}/dashboard-${w}.png`, fullPage: true });
  }
  step("dashboard ok");

  // Recipient on a phone.
  const b = await browser.newContext({ ...devices["iPhone 13"] });
  const r = await b.newPage();
  watch(r, "recipient");
  await r.goto(link, { waitUntil: "networkidle" });
  await r.screenshot({ path: `${OUT}/gift-390-wrapped.png`, fullPage: true });
  await r.getByRole("button", { name: "Unwrap it" }).click();
  await r.waitForTimeout(6000);
  await r.screenshot({ path: `${OUT}/gift-390-open.png`, fullPage: true });
  await r.getByRole("button", { name: "Claim to a wallet" }).click();
  await r.screenshot({ path: `${OUT}/gift-390-claim.png`, fullPage: true });
  await r.getByRole("button", { name: "use a demo wallet" }).click();
  await r.getByRole("button", { name: "Claim my gift" }).waitFor();
  await r.waitForTimeout(2000);
  await r.getByRole("button", { name: "Claim my gift" }).click();
  await r.getByText("Claimed", { exact: true }).waitFor({ timeout: 60000 });
  await r.screenshot({ path: `${OUT}/gift-390-claimed.png`, fullPage: true });
  step("claimed");

  await r.goto(APP + "/gifts", { waitUntil: "networkidle" });
  await r.getByRole("tab", { name: /Received/ }).click();
  await r.waitForTimeout(4000);
  await r.screenshot({ path: `${OUT}/dashboard-390-received.png`, fullPage: true });

  await p.setViewportSize({ width: 1440, height: 900 });
  await p.reload({ waitUntil: "networkidle" });
  await p.waitForTimeout(4000);
  await p.screenshot({ path: `${OUT}/dashboard-1440-after.png`, fullPage: true });
  step("done");
} catch (e) {
  console.error("FAILED", e.message);
  process.exitCode = 1;
} finally {
  console.log("errors:", errors.length ? "\n" + errors.join("\n") : "none");
  await browser.close();
}
