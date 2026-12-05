import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "You've got a gift on Unwrap",
  description: "Someone wrapped a gift for you. Open the link to see when it opens and what it's worth.",
  openGraph: { title: "You've got a gift on Unwrap", description: "Open the link to see when it opens and what it's worth." },
  twitter: { card: "summary_large_image", title: "You've got a gift on Unwrap" },
};

export default function GiftLayout({ children }: { children: React.ReactNode }) {
  return children;
}
