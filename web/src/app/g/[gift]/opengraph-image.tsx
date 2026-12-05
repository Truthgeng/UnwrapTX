// Preview card for a gift link. The contents and sender live after the # and
// never reach the server, so the card only shows when the gift opens.
import { ImageResponse } from "next/og";
import { PublicKey } from "@solana/web3.js";
import { GiftCard, OG_SIZE, ogFonts } from "@/lib/og/card";
import { fetchGift } from "@/lib/server/solana";

export const alt = "You've got a gift on Unwrap";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ gift: string }> }) {
  let line = "Tap to unwrap it. No wallet needed to look.";
  try {
    const g = await fetchGift(new PublicKey((await params).gift));
    if (g) {
      const unlock = g.unlockTs.toNumber();
      if (g.status === 1) line = "This gift has been unwrapped and claimed.";
      else if (unlock > Date.now() / 1000) {
        const d = new Date(unlock * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
        line = `It's wrapped until ${d}. Tap to see the countdown.`;
      } else line = "It's ready to open. Tap to unwrap it.";
    }
  } catch {}
  return new ImageResponse(<GiftCard title="You've got a gift" line={line} chip="Solana devnet · priced by Coingecko" />, { ...size, fonts: await ogFonts() });
}
