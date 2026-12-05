// One-time setup for Unwrap's devnet server key.
//   npm run setup-devnet
// Creates authority.json (if missing), prints the two env values to paste into
// .env.local and Vercel, and shows its devnet balance.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Connection, Keypair, LAMPORTS_PER_SOL } from "@solana/web3.js";

(async () => {
  const file = "authority.json";
  let kp: Keypair;
  if (existsSync(file)) {
    kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(file, "utf8"))));
    console.log(`Using existing ${file}`);
  } else {
    kp = Keypair.generate();
    writeFileSync(file, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
    console.log(`Created ${file} (keep it private; it is git-ignored)`);
  }
  console.log("\nPaste into .env.local and Vercel:\n");
  console.log(`UNWRAP_AUTHORITY_SECRET=${JSON.stringify(Array.from(kp.secretKey))}`);
  console.log(`NEXT_PUBLIC_UNWRAP_AUTHORITY=${kp.publicKey.toBase58()}`);
  const conn = new Connection(process.env.RPC_URL || "https://api.devnet.solana.com", "confirmed");
  try {
    const bal = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
    console.log(`\nDevnet balance: ${bal} SOL`);
    if (bal < 0.5) console.log(`Fund it at https://faucet.solana.com with address ${kp.publicKey.toBase58()}`);
  } catch {
    console.log("\nCould not reach devnet to check the balance.");
  }
})();
