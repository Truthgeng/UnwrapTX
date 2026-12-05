// Builds the send transaction. The server prices the gift with Coingecko,
// mints the pegged devnet test token to the sender, and the sender's wallet
// then signs the payment and the escrow deposit in the same transaction.
import { NextRequest, NextResponse } from "next/server";
import BN from "bn.js";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
  getMinimumBalanceForRentExemptMint,
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { giftPda, testMintFor, vaultPda } from "@/lib/chain";
import { CURRENCIES, MAX_GIFT_USD, MIN_GIFT_USD, parseAsset, TEST_DECIMALS } from "@/lib/packs";
import { quote } from "@/lib/server/pricing";
import { authority, connection, program } from "@/lib/server/solana";
import { createMetadataIx, metadataPda, metadataProgramLive, metadataUri, tokenLabel } from "@/lib/server/metadata";

const MAX_LOCK_SECS = 5 * 365 * 24 * 3600;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sender = new PublicKey(body.sender);
    const claimKey = new PublicKey(body.claimKey);
    const assetRef: string = body.asset;
    const currency: string = String(body.currency || "").toLowerCase();
    const fiat = Number(body.amount);
    const unlockTs = Math.floor(Number(body.unlockTs));
    const giftId = Uint8Array.from(Buffer.from(String(body.giftId), "hex"));

    if (!parseAsset(assetRef)) return bad("Unknown gift asset");
    if (!CURRENCIES.some((c) => c.code === currency)) return bad("Unsupported currency");
    if (!(fiat > 0)) return bad("Enter an amount");
    if (giftId.length !== 16) return bad("Bad gift id");
    const now = Math.floor(Date.now() / 1000);
    if (!(unlockTs > 0) || unlockTs > now + MAX_LOCK_SECS) return bad("Pick an open date within 5 years");

    const q = await quote(assetRef, currency);
    const tokens = fiat / q.priceLocal;
    const usd = tokens * q.priceUsd;
    if (usd < MIN_GIFT_USD) return bad(`Gifts start at $${MIN_GIFT_USD} (about ${Math.ceil((MIN_GIFT_USD / q.priceUsd) * q.priceLocal)} ${currency.toUpperCase()})`);
    if (usd > MAX_GIFT_USD) return bad(`The devnet demo caps gifts at $${MAX_GIFT_USD}`);

    const amountBase = BigInt(Math.round(tokens * 10 ** TEST_DECIMALS));
    if (amountBase <= 0n) return bad("Amount is too small for this asset");
    const usdCents = Math.round(usd * 100);
    // The sender pays the gift's value in devnet SOL at the real SOL price.
    const lamports = Math.round((usd / q.solUsd) * 1e9);

    const auth = authority();
    const conn = connection();
    const { seed, mint } = await testMintFor(assetRef, auth.publicKey);
    const senderAta = getAssociatedTokenAddressSync(mint, sender);
    const gift = giftPda(giftId);
    const vault = vaultPda(gift);

    const tx = new Transaction();
    const mintInfo = await conn.getAccountInfo(mint);
    if (!mintInfo) {
      // First gift of this asset: create its pegged test token.
      tx.add(
        SystemProgram.createAccountWithSeed({
          fromPubkey: sender,
          newAccountPubkey: mint,
          basePubkey: auth.publicKey,
          seed,
          lamports: await getMinimumBalanceForRentExemptMint(conn),
          space: MINT_SIZE,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMint2Instruction(mint, TEST_DECIMALS, auth.publicKey, null),
      );
    }
    // Give the test token a name and logo so wallets don't show "Unknown Token".
    // Skipped on clusters without the Metaplex program, such as a bare local validator.
    if ((await metadataProgramLive(conn)) && !(await conn.getAccountInfo(metadataPda(mint)))) {
      const label = tokenLabel(assetRef, { name: q.name, symbol: q.symbol });
      const origin = process.env.SITE_URL || req.nextUrl.origin;
      tx.add(createMetadataIx({ mint, mintAuthority: auth.publicKey, payer: sender, updateAuthority: auth.publicKey, ...label, uri: metadataUri(origin, assetRef) }));
    }
    tx.add(
      SystemProgram.transfer({ fromPubkey: sender, toPubkey: auth.publicKey, lamports }),
      createAssociatedTokenAccountIdempotentInstruction(sender, senderAta, sender, mint),
      createMintToInstruction(mint, senderAta, auth.publicKey, amountBase),
      await program(conn)
        .methods.createGift(Array.from(giftId), new BN(amountBase.toString()), new BN(unlockTs), claimKey, new BN(usdCents))
        .accounts({
          sender,
          mint,
          senderToken: senderAta,
          gift,
          vault,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        } as any)
        .instruction(),
    );

    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    tx.feePayer = sender;
    tx.recentBlockhash = blockhash;
    tx.partialSign(auth);

    return NextResponse.json({
      tx: tx.serialize({ requireAllSignatures: false }).toString("base64"),
      lastValidBlockHeight,
      gift: gift.toBase58(),
      mint: mint.toBase58(),
      summary: {
        name: q.name,
        symbol: q.symbol,
        tokens,
        priceLocal: q.priceLocal,
        priceUsd: q.priceUsd,
        usd,
        solCost: lamports / 1e9,
        currency,
        fiat,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not prepare the gift" }, { status: 400 });
  }
}

function bad(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}
