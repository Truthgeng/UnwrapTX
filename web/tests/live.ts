// Live check against the deployed site and devnet program.
//   npx tsx tests/live.ts <sender-keypair.json>
// The sender needs a little devnet SOL (about 0.1).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { Connection, Keypair, PublicKey, Transaction } from "@solana/web3.js";
import { getAccount, getAssociatedTokenAddressSync } from "@solana/spl-token";

const APP = process.env.APP || "https://unwraptx.vercel.app";
const conn = new Connection(process.env.RPC || "https://api.devnet.solana.com", "confirmed");
const sender = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(process.argv[2], "utf8"))));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(path: string, body?: unknown) {
  const res = await fetch(APP + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined);
  return { status: res.status, json: (await res.json()) as any };
}

async function main() {
  let n = 0;
  const ok = (s: string) => console.log(`  ok  ${++n}. ${s}`);
  console.log("sender", sender.publicKey.toBase58(), (await conn.getBalance(sender.publicKey)) / 1e9, "SOL");

  const packs = await api("/api/packs?currency=ngn");
  assert.equal(packs.status, 200, JSON.stringify(packs.json));
  ok(`live Coingecko prices: gold ₦${Math.round(packs.json.packs.find((p: any) => p.key === "gold").priceLocal)}`);

  const linkKey = Keypair.generate();
  const prep = await api("/api/gift/prepare", {
    sender: sender.publicKey.toBase58(),
    claimKey: linkKey.publicKey.toBase58(),
    asset: "pack:gold",
    currency: "ngn",
    amount: 5000,
    unlockTs: Math.floor(Date.now() / 1000) + 25,
    giftId: randomBytes(16).toString("hex"),
  });
  assert.equal(prep.status, 200, JSON.stringify(prep.json));
  const tx = Transaction.from(Buffer.from(prep.json.tx, "base64"));
  tx.partialSign(sender);
  const sendSig = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction(sendSig, "confirmed");
  ok(`sent ₦5,000 of gold (${prep.json.summary.tokens.toFixed(6)} oz) opening in 25s: ${sendSig}`);

  const locked = await api(`/api/gift/story?gift=${prep.json.gift}&asset=pack:gold&currency=ngn&reveal=1`);
  assert.equal(locked.json.open, false, JSON.stringify(locked.json));
  const early = await api("/api/gift/claim", { gift: prep.json.gift, recipient: Keypair.generate().publicKey.toBase58() });
  assert.equal(early.status, 409, JSON.stringify(early.json));
  ok("locked: contents hidden and early claim refused");

  await sleep(35000);
  const story = await api(`/api/gift/story?gift=${prep.json.gift}&asset=pack:gold&currency=ngn&reveal=1`);
  assert.equal(story.json.open, true, JSON.stringify(story.json));
  ok(`opened: worth ₦${Math.round(story.json.valueNow)}, ${story.json.series.length} chart points`);

  const recipient = Keypair.generate();
  const c = await api("/api/gift/claim", { gift: prep.json.gift, recipient: recipient.publicKey.toBase58() });
  assert.equal(c.status, 200, JSON.stringify(c.json));
  const ctx = Transaction.from(Buffer.from(c.json.tx, "base64"));
  ctx.partialSign(linkKey);
  const claimSig = await conn.sendRawTransaction(ctx.serialize());
  await conn.confirmTransaction(claimSig, "confirmed");
  const ata = await getAccount(conn, getAssociatedTokenAddressSync(new PublicKey(prep.json.mint), recipient.publicKey));
  assert.ok(ata.amount > 0n);
  assert.equal(await conn.getBalance(recipient.publicKey), 0);
  ok(`claimed to a zero-SOL wallet: ${claimSig}`);

  const mine = await api(`/api/gifts?sender=${sender.publicKey.toBase58()}`);
  assert.ok(mine.json.gifts.length >= 1, JSON.stringify(mine.json));
  ok(`My gifts lists ${mine.json.gifts.length} gift(s)`);

  console.log(`\n${n} passed. Gift page: ${APP}/g/${prep.json.gift}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
