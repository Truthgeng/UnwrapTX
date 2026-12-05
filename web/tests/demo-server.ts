// Starts the app against the local validator and the Coingecko stand-in, then
// sends a few sample gifts and prints their links. For screenshots and
// clicking through the app locally without devnet or an API key.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { Connection, Keypair, LAMPORTS_PER_SOL, Transaction } from "@solana/web3.js";
import { startMock } from "./mock-coingecko";
import { buildGiftLink } from "../src/lib/link";

const RPC = "http://127.0.0.1:8899";
const APP = "http://127.0.0.1:3100";
const conn = new Connection(RPC, "confirmed");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const authority = Keypair.generate();
  const sender = Keypair.generate();
  for (const k of [authority, sender]) {
    const sig = await conn.requestAirdrop(k.publicKey, 10 * LAMPORTS_PER_SOL);
    await conn.confirmTransaction(sig, "confirmed");
  }
  await startMock(4010);
  const env = {
    ...process.env,
    COINGECKO_API_KEY: "test-key",
    COINGECKO_BASE_URL: "http://127.0.0.1:4010/api/v3",
    RPC_URL: RPC,
    UNWRAP_AUTHORITY_SECRET: JSON.stringify(Array.from(authority.secretKey)),
    NEXT_PUBLIC_UNWRAP_AUTHORITY: authority.publicKey.toBase58(),
  };
  const server = spawn("npx", ["next", "start", "-p", "3100"], { env, stdio: "inherit" });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(APP + "/api/packs")).status) break; } catch {}
    await sleep(500);
  }

  const links: Record<string, string> = {};
  const gifts = [
    { name: "locked", asset: "pack:gold", amount: 20000, unlockIn: 3 * 86400 + 4 * 3600, note: "Merry Christmas. Don't spend it, watch it grow.", from: "Chidi", t: "christmas" },
    { name: "open", asset: "pack:spy", amount: 50000, unlockIn: -120, note: "Happy birthday! A piece of 500 companies, for you.", from: "Ada", t: "birthday" },
  ];
  for (const g of gifts) {
    const linkKey = Keypair.generate();
    const res = await fetch(APP + "/api/gift/prepare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sender: sender.publicKey.toBase58(),
        claimKey: linkKey.publicKey.toBase58(),
        asset: g.asset,
        currency: "ngn",
        amount: g.amount,
        unlockTs: Math.floor(Date.now() / 1000) + g.unlockIn,
        giftId: randomBytes(16).toString("hex"),
      }),
    });
    const prep: any = await res.json();
    if (!res.ok) throw new Error(prep.error);
    const tx = Transaction.from(Buffer.from(prep.tx, "base64"));
    tx.partialSign(sender);
    await conn.confirmTransaction(await conn.sendRawTransaction(tx.serialize()), "confirmed");
    links[g.name] = buildGiftLink(APP, prep.gift, linkKey, { f: g.from, n: g.note, t: g.t, a: g.asset, c: "ngn", v: g.amount });
  }
  writeFileSync("/tmp/unwrap-links.json", JSON.stringify(links, null, 2));
  console.log("DEMO READY", JSON.stringify(links));
  process.on("SIGTERM", () => { server.kill(); process.exit(0); });
})();
