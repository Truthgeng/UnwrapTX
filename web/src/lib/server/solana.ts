// Server-side Solana: the Unwrap authority key and the escrow program client.
import "server-only";
import { AnchorProvider, Program } from "@anchor-lang/core";
import { Connection, Keypair, PublicKey, Transaction, VersionedTransaction } from "@solana/web3.js";
import idl from "@/lib/idl.json";
import type { Unwrap } from "@/lib/unwrap-types";

let cachedAuthority: Keypair | null = null;

export function authority(): Keypair {
  if (cachedAuthority) return cachedAuthority;
  const raw = process.env.UNWRAP_AUTHORITY_SECRET;
  if (!raw) throw new Error("UNWRAP_AUTHORITY_SECRET is not set");
  cachedAuthority = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
  // Read at runtime (not inlined at build) so a mismatch is caught on the server.
  const expected = process.env["NEXT_PUBLIC_" + "UNWRAP_AUTHORITY"];
  if (expected && expected !== cachedAuthority.publicKey.toBase58()) {
    throw new Error("UNWRAP_AUTHORITY_SECRET does not match NEXT_PUBLIC_UNWRAP_AUTHORITY");
  }
  return cachedAuthority;
}

export function connection() {
  return new Connection(process.env.RPC_URL || "https://api.devnet.solana.com", "confirmed");
}

// A read-only wallet: the server signs with the authority key directly.
function readOnlyWallet(pk: PublicKey) {
  return {
    publicKey: pk,
    signTransaction: async <T extends Transaction | VersionedTransaction>(tx: T) => tx,
    signAllTransactions: async <T extends Transaction | VersionedTransaction>(txs: T[]) => txs,
  };
}

export function program(conn = connection()) {
  const provider = new AnchorProvider(conn, readOnlyWallet(PublicKey.default) as any, { commitment: "confirmed" });
  const withAddress = { ...(idl as object), address: process.env.NEXT_PUBLIC_PROGRAM_ID || (idl as any).address };
  return new Program<Unwrap>(withAddress as any, provider);
}

export type GiftAccount = {
  giftId: number[];
  sender: PublicKey;
  claimKey: PublicKey;
  mint: PublicKey;
  recipient: PublicKey;
  amount: { toString(): string };
  unlockTs: { toNumber(): number };
  createdTs: { toNumber(): number };
  usdCentsAtSend: { toNumber(): number };
  settledTs: { toNumber(): number };
  status: number;
};

export async function fetchGift(address: PublicKey): Promise<GiftAccount | null> {
  try {
    return (await (program().account as any).gift.fetch(address)) as GiftAccount;
  } catch {
    return null;
  }
}
