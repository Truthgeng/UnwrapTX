// Sends a real devnet gift through the live site and prints its full link.
//   npx tsx tests/demo-gift.ts <sender-keypair.json> <asset> <naira> <open-in-minutes> [from] [note]
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import bs58 from "bs58";
import { Connection, Keypair, Transaction } from "@solana/web3.js";

const APP = process.env.APP || "https://unwraptx.vercel.app";
const conn = new Connection("https://api.devnet.solana.com", "confirmed");
const [file, asset = "pack:gold", amount = "5000", mins = "2", from = "Truth", note = "Merry Christmas. Open it and watch it grow."] = process.argv.slice(2);
const sender = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(file, "utf8"))));
const b64url = (s: string) => Buffer.from(s, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function main() {
  const linkKey = Keypair.generate();
  const unlockTs = Math.floor(Date.now() / 1000) + Math.round(Number(mins) * 60);
  const res = await fetch(APP + "/api/gift/prepare", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sender: sender.publicKey.toBase58(), claimKey: linkKey.publicKey.toBase58(), asset, currency: "ngn", amount: Number(amount), unlockTs, giftId: randomBytes(16).toString("hex") }),
  });
  const prep: any = await res.json();
  if (res.status !== 200) throw new Error(JSON.stringify(prep));
  const tx = Transaction.from(Buffer.from(prep.tx, "base64"));
  tx.partialSign(sender);
  const sig = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction(sig, "confirmed");
  const d = b64url(JSON.stringify({ f: from, n: note, t: "christmas", a: asset, c: "ngn", v: Number(amount) }));
  console.log(`LINK ${APP}/g/${prep.gift}#k=${bs58.encode(linkKey.secretKey)}&d=${d}`);
  console.log(`opens ${new Date(unlockTs * 1000).toISOString()} tx ${sig}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
