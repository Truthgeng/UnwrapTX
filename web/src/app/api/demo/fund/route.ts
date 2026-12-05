// Tops up a browser demo wallet with a little devnet SOL so anyone can try
// Unwrap without installing a wallet. Devnet only, with simple caps. The SOL a
// demo gift costs flows back to Unwrap's key, so the float mostly recycles.
import { NextRequest, NextResponse } from "next/server";
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { authority, connection } from "@/lib/server/solana";

const TOP_UP = 0.1 * LAMPORTS_PER_SOL;
const ONLY_BELOW = 0.03 * LAMPORTS_PER_SOL;
const KEEP_IN_RESERVE = 0.6 * LAMPORTS_PER_SOL;
const PER_IP_PER_HOUR = 4;
const seen = new Map<string, number[]>(); // best effort, per server instance

export async function POST(req: NextRequest) {
  try {
    if (!(process.env.RPC_URL || "").includes("devnet") && process.env.DEMO_FUND_ANY_CLUSTER !== "1") return NextResponse.json({ error: "Demo wallets only run on devnet" }, { status: 403 });
    const { wallet } = await req.json();
    const to = new PublicKey(wallet);
    const conn = connection();
    const balance = await conn.getBalance(to);
    if (balance >= ONLY_BELOW) return NextResponse.json({ funded: false, balance: balance / LAMPORTS_PER_SOL });

    const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
    const now = Date.now();
    const recent = (seen.get(ip) || []).filter((t) => now - t < 3600_000);
    if (recent.length >= PER_IP_PER_HOUR) return NextResponse.json({ error: "Demo limit reached for now. Try again in an hour." }, { status: 429 });

    const auth = authority();
    if ((await conn.getBalance(auth.publicKey)) < KEEP_IN_RESERVE + TOP_UP) {
      return NextResponse.json({ error: "The demo float is empty right now. Connect a devnet wallet instead." }, { status: 503 });
    }
    const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: auth.publicKey, toPubkey: to, lamports: TOP_UP }));
    const sig = await conn.sendTransaction(tx, [auth]);
    await conn.confirmTransaction(sig, "confirmed");
    seen.set(ip, [...recent, now]);
    return NextResponse.json({ funded: true, signature: sig, balance: (balance + TOP_UP) / LAMPORTS_PER_SOL });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not fund the demo wallet" }, { status: 400 });
  }
}
