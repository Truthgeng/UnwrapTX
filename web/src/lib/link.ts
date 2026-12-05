// The gift link: /g/<gift address>#k=<link secret>&d=<details>
// Everything after "#" stays in the browser and never reaches Unwrap's server.
import bs58 from "bs58";
import { Keypair } from "@solana/web3.js";

export type GiftDetails = {
  f: string; // from name
  n: string; // note
  t: string; // theme key
  a: string; // asset ref
  c: string; // currency code
  v: number; // amount in that currency at send
};

const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

export function buildGiftLink(origin: string, gift: string, linkKey: Keypair, details: GiftDetails) {
  const k = bs58.encode(linkKey.secretKey);
  const d = b64url(JSON.stringify(details));
  return `${origin}/g/${gift}#k=${k}&d=${d}`;
}

export function readGiftHash(hash: string): { key: Keypair | null; details: GiftDetails | null } {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  let key: Keypair | null = null;
  let details: GiftDetails | null = null;
  try {
    const k = params.get("k");
    if (k) key = Keypair.fromSecretKey(bs58.decode(k));
  } catch {}
  try {
    const d = params.get("d");
    if (d) details = JSON.parse(unb64url(d));
  } catch {}
  return { key, details };
}

// The sender's own record of gifts they sent, kept in this browser only.
export type SentGift = { gift: string; link: string; details: GiftDetails; unlockTs: number; createdAt: number; signature: string };
const STORE = "unwrap.sent.v1";

export function loadSent(): SentGift[] {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
}

export function saveSent(g: SentGift) {
  try {
    const all = loadSent().filter((x) => x.gift !== g.gift);
    localStorage.setItem(STORE, JSON.stringify([g, ...all].slice(0, 200)));
  } catch {}
}

// Gifts opened in this browser, so the dashboard can show gifts waiting for you
// before they are claimed to a wallet.
export type InboxGift = { gift: string; link: string; details: GiftDetails; firstSeen: number };
const INBOX = "unwrap.inbox.v1";

export function loadInbox(): InboxGift[] {
  try {
    return JSON.parse(localStorage.getItem(INBOX) || "[]");
  } catch {
    return [];
  }
}

export function saveInbox(g: Omit<InboxGift, "firstSeen">) {
  try {
    const all = loadInbox();
    const prev = all.find((x) => x.gift === g.gift);
    const rest = all.filter((x) => x.gift !== g.gift);
    localStorage.setItem(INBOX, JSON.stringify([{ ...g, firstSeen: prev?.firstSeen ?? Math.floor(Date.now() / 1000) }, ...rest].slice(0, 200)));
  } catch {}
}

/** Opens the same page inside Phantom's in-app browser (for phones). */
export function phantomBrowseUrl(href: string) {
  const origin = new URL(href).origin;
  return `https://phantom.app/ul/browse/${encodeURIComponent(href)}?ref=${encodeURIComponent(origin)}`;
}
