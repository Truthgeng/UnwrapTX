// Builds the "take it back" transaction for a sender. The escrow program only
// allows it once a gift has sat unclaimed for 90 days after it opened.
import { NextRequest, NextResponse } from "next/server";
import { PublicKey, Transaction } from "@solana/web3.js";
import { createAssociatedTokenAccountIdempotentInstruction, getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { vaultPda } from "@/lib/chain";
import { connection, fetchGift, program } from "@/lib/server/solana";

const RECLAIM_DELAY_SECS = 90 * 24 * 3600;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const giftAddr = new PublicKey(body.gift);
    const sender = new PublicKey(body.sender);
    const gift = await fetchGift(giftAddr);
    if (!gift) return NextResponse.json({ error: "Gift not found" }, { status: 404 });
    if (!gift.sender.equals(sender)) return NextResponse.json({ error: "Only the sender can take a gift back" }, { status: 403 });
    if (gift.status !== 0) return NextResponse.json({ error: "This gift is already settled" }, { status: 409 });
    const from = gift.unlockTs.toNumber() + RECLAIM_DELAY_SECS;
    if (Math.floor(Date.now() / 1000) < from) return NextResponse.json({ error: "Too early to take it back", availableFrom: from }, { status: 409 });

    const conn = connection();
    const senderToken = getAssociatedTokenAddressSync(gift.mint, sender);
    const ix = await program(conn)
      .methods.reclaim()
      .accounts({ sender, gift: giftAddr, mint: gift.mint, vault: vaultPda(giftAddr), senderToken, tokenProgram: TOKEN_PROGRAM_ID } as any)
      .instruction();
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    const tx = new Transaction({ feePayer: sender, recentBlockhash: blockhash }).add(
      createAssociatedTokenAccountIdempotentInstruction(sender, senderToken, sender, gift.mint),
      ix,
    );
    return NextResponse.json({ tx: tx.serialize({ requireAllSignatures: false }).toString("base64"), lastValidBlockHeight });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not build the reclaim" }, { status: 400 });
  }
}
