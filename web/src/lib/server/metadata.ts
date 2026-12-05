// Token metadata for the devnet test tokens, so wallets show a name,
// symbol and logo instead of "Unknown Token". Uses the Metaplex Token
// Metadata program (CreateMetadataAccountV3), encoded by hand.
import "server-only";
import { Connection, PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { parseAsset } from "@/lib/packs";

export const TOKEN_METADATA_PROGRAM = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

const PACK_NAMES: Record<string, string> = {
  btc: "Bitcoin",
  gold: "Gold xStock",
  aapl: "Apple xStock",
  spy: "S&P 500 xStock",
  sol: "Solana",
  usd: "USD Coin",
};

export function metadataPda(mint: PublicKey) {
  return PublicKey.findProgramAddressSync([Buffer.from("metadata"), TOKEN_METADATA_PROGRAM.toBuffer(), mint.toBuffer()], TOKEN_METADATA_PROGRAM)[0];
}

/** On-chain name and symbol for an asset's test token. */
export function tokenLabel(assetRef: string, fallback?: { name: string; symbol: string }) {
  const a = parseAsset(assetRef);
  const base = a?.type === "pack" ? PACK_NAMES[a.pack.key] ?? a.pack.symbol : fallback?.name ?? "Token";
  const symbol = (a?.type === "pack" ? a.pack.symbol : fallback?.symbol ?? "TKN").slice(0, 10);
  const suffix = " (Unwrap devnet)";
  const name = (base.length + suffix.length <= 32 ? base + suffix : base.slice(0, 32 - suffix.length) + suffix).trim();
  return { name, symbol };
}

export function metadataUri(origin: string, assetRef: string) {
  return `${origin}/api/meta/${encodeURIComponent(assetRef)}`;
}

function str(s: string) {
  const b = Buffer.from(s, "utf8");
  const len = Buffer.alloc(4);
  len.writeUInt32LE(b.length);
  return Buffer.concat([len, b]);
}

export function createMetadataIx(p: { mint: PublicKey; mintAuthority: PublicKey; payer: PublicKey; updateAuthority: PublicKey; name: string; symbol: string; uri: string }) {
  const fee = Buffer.alloc(2); // seller fee basis points = 0
  const data = Buffer.concat([
    Buffer.from([33]), // CreateMetadataAccountV3
    str(p.name),
    str(p.symbol),
    str(p.uri),
    fee,
    Buffer.from([0, 0, 0]), // creators, collection, uses: None
    Buffer.from([1]), // is_mutable
    Buffer.from([0]), // collection_details: None
  ]);
  return new TransactionInstruction({
    programId: TOKEN_METADATA_PROGRAM,
    keys: [
      { pubkey: metadataPda(p.mint), isSigner: false, isWritable: true },
      { pubkey: p.mint, isSigner: false, isWritable: false },
      { pubkey: p.mintAuthority, isSigner: true, isWritable: false },
      { pubkey: p.payer, isSigner: true, isWritable: true },
      { pubkey: p.updateAuthority, isSigner: true, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
}

let live: boolean | null = null;
export async function metadataProgramLive(conn: Connection) {
  if (live === null) live = !!(await conn.getAccountInfo(TOKEN_METADATA_PROGRAM))?.executable;
  return live;
}
