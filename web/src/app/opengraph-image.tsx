import { ImageResponse } from "next/og";
import { GiftCard, OG_SIZE, ogFonts } from "@/lib/og/card";

export const alt = "Unwrap: crypto gifts that grow";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <GiftCard title="Gifts that grow" line="Send Bitcoin, gold or a slice of Apple in your own currency. It opens on the day you pick." chip="Built on Solana · prices by Coingecko" />,
    { ...size, fonts: await ogFonts() },
  );
}
