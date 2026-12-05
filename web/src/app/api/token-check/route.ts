// Safety check for "any Solana token" gifts.
import { NextRequest, NextResponse } from "next/server";
import { checkToken } from "@/lib/server/safety";

export async function GET(req: NextRequest) {
  const address = (req.nextUrl.searchParams.get("address") || "").trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
    return NextResponse.json({ error: "That is not a Solana token address" }, { status: 400 });
  }
  try {
    return NextResponse.json(await checkToken(address));
  } catch (e: any) {
    const notFound = String(e.message).includes(" 404 ");
    return NextResponse.json(
      { error: notFound ? "Coingecko has no data for this token on Solana" : e.message },
      { status: notFound ? 404 : 502 },
    );
  }
}
