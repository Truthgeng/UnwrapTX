// A built-in demo wallet so anyone can try Unwrap without installing one.
// The key lives in this browser only and the wallet holds devnet SOL only.
import { BaseSignerWalletAdapter, WalletName, WalletReadyState, WalletNotConnectedError } from "@solana/wallet-adapter-base";
import { Keypair, PublicKey, Transaction, VersionedTransaction } from "@solana/web3.js";
import bs58 from "bs58";

export const DemoWalletName = "Demo wallet" as WalletName<"Demo wallet">;
const STORE = "unwrap.demo-wallet.v1";

const ICON =
  "data:image/svg+xml;base64," +
  (typeof btoa === "function"
    ? btoa(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#4BCC00"/><rect x="14" y="26" width="36" height="26" rx="4" fill="#19412D"/><rect x="11" y="19" width="42" height="10" rx="3" fill="#FAD84B"/><rect x="29" y="19" width="6" height="33" fill="#FF3A33"/></svg>',
      )
    : "");

export function loadDemoKeypair(create = true): Keypair | null {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) return Keypair.fromSecretKey(bs58.decode(raw));
    if (!create) return null;
    const kp = Keypair.generate();
    localStorage.setItem(STORE, bs58.encode(kp.secretKey));
    return kp;
  } catch {
    return null;
  }
}

export async function topUpDemo(wallet: PublicKey): Promise<{ funded?: boolean; error?: string; balance?: number }> {
  try {
    const r = await fetch("/api/demo/fund", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: wallet.toBase58() }) });
    return await r.json();
  } catch {
    return { error: "Could not reach Unwrap to fund the demo wallet" };
  }
}

export class DemoWalletAdapter extends BaseSignerWalletAdapter {
  name = DemoWalletName;
  url = "https://unwraptx.vercel.app";
  icon = ICON;
  readonly supportedTransactionVersions = new Set(["legacy" as const, 0 as const]);
  private _keypair: Keypair | null = null;
  private _connecting = false;

  get publicKey() {
    return this._keypair?.publicKey ?? null;
  }
  get connecting() {
    return this._connecting;
  }
  get readyState() {
    return typeof window === "undefined" ? WalletReadyState.Unsupported : WalletReadyState.Installed; // listed with installed wallets, not under "More options"
  }

  async connect() {
    // Re-announce if already connected: the provider may have attached its
    // listener after the first announcement.
    if (this._keypair) return void this.emit("connect", this._keypair.publicKey);
    if (this._connecting) return;
    this._connecting = true;
    try {
      const kp = loadDemoKeypair(true);
      if (!kp) throw new Error("This browser blocks local storage, so the demo wallet can't start");
      // Let React attach the provider's listeners for a freshly selected wallet first.
      await new Promise((r) => setTimeout(r, 0));
      this._keypair = kp;
      this.emit("connect", kp.publicKey);
      void topUpDemo(kp.publicKey).then(() => window.dispatchEvent(new Event("unwrap:demo-funded")));
    } catch (e: any) {
      this.emit("error", e);
      throw e;
    } finally {
      this._connecting = false;
    }
  }

  async disconnect() {
    this._keypair = null;
    this.emit("disconnect");
  }

  async signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T> {
    if (!this._keypair) throw new WalletNotConnectedError();
    if (tx instanceof VersionedTransaction) tx.sign([this._keypair]);
    else tx.partialSign(this._keypair);
    return tx;
  }
}
