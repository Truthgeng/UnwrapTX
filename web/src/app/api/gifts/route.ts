// Gifts a wallet has sent, read straight from the escrow program on devnet.
import { NextRequest, NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { program } from "@/lib/server/solana";

export async function GET(req: NextRequest) {
  try {
    const sender = new PublicKey(req.nextUrl.searchParams.get("sender") || "");
    // Gift layout: 8-byte discriminator, 16-byte gift id, then the sender key.
    const all = await (program().account as any).gift.all([{ memcmp: { offset: 8 + 16, bytes: sender.toBase58() } }]);
    return NextResponse.json({
      gifts: all
        .map((g: any) => ({
          gift: g.publicKey.toBase58(),
          status: g.account.status === 0 ? "locked" : g.account.status === 1 ? "claimed" : "returned",
          unlockTs: g.account.unlockTs.toNumber(),
          createdTs: g.account.createdTs.toNumber(),
          usdAtSend: g.account.usdCentsAtSend.toNumber() / 100,
        }))
        .sort((a: any, b: any) => b.createdTs - a.createdTs),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
