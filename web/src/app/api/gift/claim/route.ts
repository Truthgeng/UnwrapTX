// The claim relayer. Builds the claim transaction with Unwrap's key as fee
// payer, so the recipient needs no SOL. The browser adds the gift link's
// signature and sends it. The relayer never holds or moves a gift itself.
import { NextRequest, NextResponse } from "next/server";
import { PublicKey, Transaction } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { vaultPda } from "@/lib/chain";
import { authority, connection, fetchGift, program } from "@/lib/server/solana";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const giftAddr = new PublicKey(body.gift);
    const recipient = new PublicKey(body.recipient);
    const gift = await fetchGift(giftAddr);
    if (!gift) return NextResponse.json({ error: "Gift not found" }, { status: 404 });
    if (gift.status !== 0) return NextResponse.json({ error: "This gift was already claimed" }, { status: 409 });
    if (gift.unlockTs.toNumber() > Math.floor(Date.now() / 1000)) {
      return NextResponse.json({ error: "This gift has not opened yet" }, { status: 409 });
    }

    const auth = authority();
    const conn = connection();
    const ix = await program(conn)
      .methods.claim()
      .accounts({
        feePayer: auth.publicKey,
        claimAuthority: gift.claimKey,
        gift: giftAddr,
        mint: gift.mint,
        vault: vaultPda(giftAddr),
        recipient,
        recipientToken: getAssociatedTokenAddressSync(gift.mint, recipient),
        sender: gift.sender,
      } as any)
      .instruction();

    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    const tx = new Transaction({ feePayer: auth.publicKey, recentBlockhash: blockhash }).add(ix);
    tx.partialSign(auth);
    return NextResponse.json({
      tx: tx.serialize({ requireAllSignatures: false }).toString("base64"),
      lastValidBlockHeight,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not build the claim" }, { status: 400 });
  }
}
