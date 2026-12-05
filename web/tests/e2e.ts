// End-to-end: real app server + real escrow program on a local validator,
// with a Coingecko stand-in. Sends, waits, unwraps and claims gifts through
// the same API routes the browser uses.
//
//   solana-test-validator --reset --bpf-program <PROGRAM_ID> ../target/deploy/unwrap.so
//   npx tsx tests/e2e.ts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, Transaction } from "@solana/web3.js";
import { getAccount, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { MOCK_TOKENS, startMock } from "./mock-coingecko";

const RPC = "http://127.0.0.1:8899";
const APP = "http://127.0.0.1:3100";
const conn = new Connection(RPC, "confirmed");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function airdrop(pk: PublicKey, sol: number) {
  const sig = await conn.requestAirdrop(pk, sol * LAMPORTS_PER_SOL);
  await conn.confirmTransaction(sig, "confirmed");
}

async function api(path: string, body?: unknown) {
  const res = await fetch(APP + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined);
  return { status: res.status, json: (await res.json()) as any };
}

async function main() {
  const authority = Keypair.generate();
  const sender = Keypair.generate();
  await airdrop(authority.publicKey, 10);
  await airdrop(sender.publicKey, 10);

  const stopMock = await startMock(4010);
  const env = {
    ...process.env,
    PORT: "3100",
    COINGECKO_API_KEY: "test-key",
    COINGECKO_API_PLAN: "pro",
    COINGECKO_BASE_URL: "http://127.0.0.1:4010/api/v3",
    RPC_URL: RPC,
    NEXT_PUBLIC_RPC_URL: RPC,
    UNWRAP_AUTHORITY_SECRET: JSON.stringify(Array.from(authority.secretKey)),
    NEXT_PUBLIC_UNWRAP_AUTHORITY: authority.publicKey.toBase58(),
    NO_PROXY: "127.0.0.1,localhost",
    no_proxy: "127.0.0.1,localhost",
  };
  const server = spawn("npx", ["next", "start", "-p", "3100"], { env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(APP + "/api/packs?currency=ngn")).status) break;
    } catch {}
    await sleep(500);
  }

  let passed = 0;
  const ok = (name: string) => console.log(`  ok  ${++passed}. ${name}`);

  try {
    // Prices
    const packs = await api("/api/packs?currency=ngn");
    assert.equal(packs.status, 200, JSON.stringify(packs.json));
    assert.equal(packs.json.packs.length, 6);
    assert.ok(packs.json.packs.find((p: any) => p.key === "gold").priceLocal > 0);
    ok("pack prices load in naira");

    async function send(asset: string, amount: number, unlockInSecs: number) {
      const linkKey = Keypair.generate();
      const prep = await api("/api/gift/prepare", {
        sender: sender.publicKey.toBase58(),
        claimKey: linkKey.publicKey.toBase58(),
        asset,
        currency: "ngn",
        amount,
        unlockTs: Math.floor(Date.now() / 1000) + unlockInSecs,
        giftId: randomBytes(16).toString("hex"),
      });
      assert.equal(prep.status, 200, JSON.stringify(prep.json));
      const tx = Transaction.from(Buffer.from(prep.json.tx, "base64"));
      tx.partialSign(sender); // what the wallet does
      const sig = await conn.sendRawTransaction(tx.serialize());
      await conn.confirmTransaction(sig, "confirmed");
      return { gift: prep.json.gift as string, mint: new PublicKey(prep.json.mint), linkKey, summary: prep.json.summary };
    }

    async function claim(g: { gift: string; linkKey: Keypair }, recipient: PublicKey) {
      const r = await api("/api/gift/claim", { gift: g.gift, recipient: recipient.toBase58() });
      if (r.status !== 200) return r;
      const tx = Transaction.from(Buffer.from(r.json.tx, "base64"));
      tx.partialSign(g.linkKey); // what the gift page does with the link key
      const sig = await conn.sendRawTransaction(tx.serialize());
      await conn.confirmTransaction(sig, "confirmed");
      return { status: 200, json: { sig } };
    }

    // Send a gold gift that opens in 20 seconds.
    const gold = await send("pack:gold", 20000, 20);
    const expectedTokens = 20000 / (398.4 * 1460);
    assert.ok(Math.abs(gold.summary.tokens - expectedTokens) / expectedTokens < 1e-6);
    assert.ok(Math.abs(gold.summary.usd - 20000 / 1460) < 0.01);
    ok("send: ₦20,000 of digital gold priced at the Coingecko rate and locked on chain");

    const locked = await api(`/api/gift/story?gift=${gold.gift}&asset=pack:gold&currency=ngn&reveal=1`);
    assert.equal(locked.status, 200, JSON.stringify(locked.json));
    assert.equal(locked.json.open, false);
    assert.equal(locked.json.valueNow, undefined, "contents must stay hidden before it opens");
    ok("story before the open time hides the contents");

    const early = await claim(gold, Keypair.generate().publicKey);
    assert.equal(early.status, 409);
    ok("relayer refuses to claim before the open time");

    const wrongAsset = await api(`/api/gift/story?gift=${gold.gift}&asset=pack:btc&currency=ngn`);
    assert.equal(wrongAsset.status, 400);
    ok("a link whose asset does not match the on-chain mint is rejected");

    await sleep(26000);
    const story = await api(`/api/gift/story?gift=${gold.gift}&asset=pack:gold&currency=ngn&reveal=1`);
    assert.equal(story.status, 200, JSON.stringify(story.json));
    assert.equal(story.json.open, true);
    assert.ok(story.json.valueNow > 0 && story.json.valueAtSend > 0 && story.json.series.length > 10);
    assert.equal(story.json.status, "locked");
    ok(`story after opening: worth ₦${Math.round(story.json.valueNow)} now, ₦${Math.round(story.json.valueAtSend)} at send, ${story.json.series.length} chart points`);

    const recipient = Keypair.generate(); // a brand-new wallet with zero SOL
    const c = await claim(gold, recipient.publicKey);
    assert.equal(c.status, 200, JSON.stringify(c.json));
    const ata = await getAccount(conn, getAssociatedTokenAddressSync(gold.mint, recipient.publicKey));
    assert.equal(ata.amount, BigInt(Math.round(expectedTokens * 1e9)));
    assert.equal(await conn.getBalance(recipient.publicKey), 0);
    ok("claim to a wallet with no SOL: relayer pays, recipient gets the tokens");

    const after = await api(`/api/gift/story?gift=${gold.gift}&asset=pack:gold&currency=ngn&reveal=1`);
    assert.equal(after.json.status, "claimed");
    assert.equal(after.json.recipient, recipient.publicKey.toBase58());
    assert.ok(after.json.valueNow > 0, "the gift page keeps tracking value after claim");
    ok("after claim the gift page shows claimed and keeps tracking value");

    const twice = await claim(gold, Keypair.generate().publicKey);
    assert.equal(twice.status, 409);
    ok("a second claim is refused");

    // A second gold gift reuses the same pegged mint.
    const gold2 = await send("pack:gold", 5000, -120);
    assert.ok(gold2.mint.equals(gold.mint));
    ok("open-now gift of the same pack reuses the pegged test token");

    // Memecoin path: safety check, then wrap.
    const bonk = await api(`/api/token-check?address=${MOCK_TOKENS.BONK}`);
    assert.equal(bonk.status, 200, JSON.stringify(bonk.json));
    assert.equal(bonk.json.verdict, "high-risk");
    const rug = await api(`/api/token-check?address=${MOCK_TOKENS.RUG}`);
    assert.equal(rug.json.verdict, "blocked");
    ok("safety check: BONK passes as high risk, a rug-shaped token is blocked");

    const rugPrep = await api("/api/gift/prepare", {
      sender: sender.publicKey.toBase58(),
      claimKey: Keypair.generate().publicKey.toBase58(),
      asset: `token:${MOCK_TOKENS.RUG}`,
      currency: "ngn",
      amount: 20000,
      unlockTs: Math.floor(Date.now() / 1000),
      giftId: randomBytes(16).toString("hex"),
    });
    assert.equal(rugPrep.status, 400);
    ok("the server refuses to wrap a blocked token even if the page is bypassed");

    const meme = await send(`token:${MOCK_TOKENS.BONK}`, 10000, -120);
    const memeStory = await api(`/api/gift/story?gift=${meme.gift}&asset=token:${MOCK_TOKENS.BONK}&currency=ngn&reveal=1`);
    assert.equal(memeStory.status, 200, JSON.stringify(memeStory.json));
    assert.equal(memeStory.json.asset.symbol, "BONK");
    assert.ok(memeStory.json.series.length > 5);
    const mc = await claim(meme, Keypair.generate().publicKey);
    assert.equal(mc.status, 200);
    ok("BONK gift: wrapped, story from pool history, claimed");

    const mine = await api(`/api/gifts?sender=${sender.publicKey.toBase58()}`);
    assert.equal(mine.json.gifts.length, 3);
    ok("My gifts lists all 3 gifts from the chain");

    const board = await api(`/api/gifts?wallet=${sender.publicKey.toBase58()}&currency=ngn`);
    assert.equal(board.json.totals.sentCount, 3);
    assert.equal(board.json.totals.peopleGifted, 2);
    assert.equal(board.json.totals.waitingToBeClaimed, 1);
    assert.ok(board.json.totals.sentValueNow > 0);
    const theirs = await api(`/api/gifts?wallet=${recipient.publicKey.toBase58()}&currency=ngn`);
    assert.equal(theirs.json.totals.receivedCount, 1);
    assert.equal(theirs.json.totals.peopleWhoGiftedYou, 1);
    assert.equal(theirs.json.received[0].asset.key, "gold");
    ok("dashboard: 3 sent, 2 people gifted, 1 waiting; the recipient sees 1 gift from 1 person");

    const early2 = await api("/api/gift/reclaim", { gift: gold2.gift, sender: sender.publicKey.toBase58() });
    assert.equal(early2.status, 409);
    const notMine = await api("/api/gift/reclaim", { gift: gold2.gift, sender: Keypair.generate().publicKey.toBase58() });
    assert.equal(notMine.status, 403);
    ok("take-back is refused before 90 days and for anyone but the sender");

    const tooBig = await api("/api/gift/prepare", {
      sender: sender.publicKey.toBase58(),
      claimKey: Keypair.generate().publicKey.toBase58(),
      asset: "pack:btc",
      currency: "ngn",
      amount: 5_000_000,
      unlockTs: Math.floor(Date.now() / 1000),
      giftId: randomBytes(16).toString("hex"),
    });
    assert.equal(tooBig.status, 400);
    ok("gifts over the $1,000 demo cap are refused");

    console.log(`\n${passed} passed`);
  } catch (e) {
    console.error(e);
    console.error("--- server log ---\n" + log.slice(-3000));
    process.exitCode = 1;
  } finally {
    server.kill();
    stopMock();
    process.exit(process.exitCode ?? 0);
  }
}

main();
