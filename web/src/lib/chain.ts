// Addresses and PDAs shared by browser and server.
import { PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import idl from "./idl.json";

export const PROGRAM_ID = new PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID || (idl as { address: string }).address);
export const RPC_URL_PUBLIC = process.env.NEXT_PUBLIC_RPC_URL || "https://api.devnet.solana.com";
export const CLUSTER = "devnet";

export function authorityPubkey(): PublicKey {
  const v = process.env.NEXT_PUBLIC_UNWRAP_AUTHORITY;
  if (!v) throw new Error("NEXT_PUBLIC_UNWRAP_AUTHORITY is not set");
  return new PublicKey(v);
}

export function giftPda(giftId: Uint8Array) {
  return PublicKey.findProgramAddressSync([Buffer.from("gift"), Buffer.from(giftId)], PROGRAM_ID)[0];
}

export function vaultPda(gift: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from("vault"), gift.toBuffer()], PROGRAM_ID)[0];
}

// Seed for the devnet test token that stands in for an asset.
// Packs use "p-<key>"; any other token uses "t-" + the first 30 hex chars of
// sha256(mainnet address). Seeds are at most 32 characters.
export async function mintSeed(assetRef: string): Promise<string> {
  if (assetRef.startsWith("pack:")) return `p-${assetRef.slice(5)}`;
  const address = assetRef.slice(6);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `t-${hex.slice(0, 30)}`;
}

export async function testMintFor(assetRef: string, authority = authorityPubkey()) {
  const seed = await mintSeed(assetRef);
  const mint = await PublicKey.createWithSeed(authority, seed, TOKEN_PROGRAM_ID);
  return { seed, mint };
}

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=${CLUSTER}`;
export const explorerAddr = (a: string) => `https://explorer.solana.com/address/${a}?cluster=${CLUSTER}`;
