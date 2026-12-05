// End-to-end tests for the Unwrap escrow program against a local validator.
// Run: solana-test-validator --reset --bpf-program <ID> target/deploy/unwrap.so
//      then: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import BN from "bn.js";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
} from "@solana/web3.js";
import {
  createMint,
  getAccount,
  getAssociatedTokenAddressSync,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

// Anchor's Node wallet ships in the CommonJS build only.
const anchor = createRequire(import.meta.url)("@anchor-lang/core");

const RPC = process.env.RPC_URL ?? "http://127.0.0.1:8899";
const idl = JSON.parse(readFileSync("target/idl/unwrap.json", "utf8"));
const connection = new Connection(RPC, "confirmed");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fund(kp: Keypair, sol = 5) {
  const sig = await connection.requestAirdrop(kp.publicKey, sol * LAMPORTS_PER_SOL);
  await connection.confirmTransaction(sig, "confirmed");
}

function programFor(payer: Keypair) {
  const wallet = new anchor.Wallet(payer);
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  return new anchor.Program(idl, provider);
}

function giftPdas(programId: PublicKey, giftId: Buffer) {
  const [gift] = PublicKey.findProgramAddressSync([Buffer.from("gift"), giftId], programId);
  const [vault] = PublicKey.findProgramAddressSync([Buffer.from("vault"), gift.toBuffer()], programId);
  return { gift, vault };
}

async function expectError(p: Promise<unknown>, code: string | string[]) {
  const codes = Array.isArray(code) ? code : [code];
  try {
    await p;
  } catch (e: any) {
    const text = String(e?.error?.errorCode?.code ?? "") + " " + String(e?.message ?? "") + " " + (e?.logs ?? []).join("\n");
    assert.ok(codes.some((c) => text.includes(c)), `expected ${codes.join(" or ")}, got: ${text.slice(0, 400)}`);
    return;
  }
  assert.fail(`expected ${codes.join(" or ")}, but the transaction succeeded`);
}

async function main() {
  const sender = Keypair.generate();
  const relayer = Keypair.generate();
  await fund(sender);
  await fund(relayer);

  const program = programFor(sender);
  const relayerProgram = programFor(relayer);

  // A pegged test token, like dGOLD on devnet. 6 decimals.
  const mint = await createMint(connection, sender, sender.publicKey, null, 6);
  const senderAta = await getOrCreateAssociatedTokenAccount(connection, sender, mint, sender.publicKey);
  await mintTo(connection, sender, mint, senderAta.address, sender, 1_000_000_000);

  async function createGift(amount: number, unlockInSecs: number) {
    const giftId = randomBytes(16);
    const linkKey = Keypair.generate();
    const now = Math.floor(Date.now() / 1000);
    const { gift, vault } = giftPdas(program.programId, giftId);
    await program.methods
      .createGift([...giftId], new BN(amount), new BN(now + unlockInSecs), linkKey.publicKey, new BN(1342))
      .accounts({
        sender: sender.publicKey,
        mint,
        senderToken: senderAta.address,
        gift,
        vault,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      } as any)
      .rpc();
    return { giftId, linkKey, gift, vault };
  }

  function claim(g: { linkKey: Keypair; gift: PublicKey; vault: PublicKey }, recipient: PublicKey, signer = g.linkKey) {
    return relayerProgram.methods
      .claim()
      .accounts({
        feePayer: relayer.publicKey,
        claimAuthority: signer.publicKey,
        gift: g.gift,
        mint,
        vault: g.vault,
        recipient,
        recipientToken: getAssociatedTokenAddressSync(mint, recipient),
        sender: sender.publicKey,
      } as any)
      .signers([signer])
      .rpc();
  }

  let passed = 0;
  const ok = (name: string) => {
    passed++;
    console.log(`  ok  ${name}`);
  };

  // 1. A locked gift holds the tokens and records the gift.
  const locked = await createGift(250_000, 6);
  const vaultAcc = await getAccount(connection, locked.vault);
  assert.equal(vaultAcc.amount, 250_000n);
  const rec: any = await (program.account as any).gift.fetch(locked.gift);
  assert.equal(rec.amount.toString(), "250000");
  assert.equal(rec.usdCentsAtSend.toString(), "1342");
  assert.equal(rec.status, 0);
  assert.ok(rec.claimKey.equals(locked.linkKey.publicKey));
  ok("create_gift locks the tokens in the vault and stores the gift");

  // 2. It cannot be claimed before it opens.
  const recipient = Keypair.generate(); // a brand-new wallet with no SOL
  await expectError(claim(locked, recipient.publicKey), "NotOpenYet");
  ok("claim before the open time fails with NotOpenYet");

  // 3. A key that is not the link's key cannot claim.
  await sleep(20000);
  await expectError(claim(locked, recipient.publicKey, Keypair.generate()), "WrongClaimKey");
  ok("claim with the wrong link key fails with WrongClaimKey");

  // 4. After it opens, the link key claims it to a wallet with no SOL.
  const senderLamportsBefore = await connection.getBalance(sender.publicKey);
  await claim(locked, recipient.publicKey);
  const recAta = await getAccount(connection, getAssociatedTokenAddressSync(mint, recipient.publicKey));
  assert.equal(recAta.amount, 250_000n);
  assert.equal(await connection.getBalance(recipient.publicKey), 0);
  assert.equal(await connection.getAccountInfo(locked.vault), null);
  assert.ok((await connection.getBalance(sender.publicKey)) > senderLamportsBefore);
  const after: any = await (program.account as any).gift.fetch(locked.gift);
  assert.equal(after.status, 1);
  assert.ok(after.recipient.equals(recipient.publicKey));
  ok("claim after the open time pays the recipient, closes the vault, refunds rent to the sender");

  // 5. It cannot be claimed twice (the vault is already closed).
  await expectError(claim(locked, Keypair.generate().publicKey), ["AlreadySettled", "AccountNotInitialized"]);
  ok("a second claim is refused");

  // 6. "Open now" gifts can be claimed straight away.
  const openNow = await createGift(1_000, -120);
  await claim(openNow, recipient.publicKey);
  ok("an open-now gift can be claimed immediately");

  // 7. The sender cannot reclaim before 90 days past the open time.
  const unclaimed = await createGift(5_000, -120);
  await expectError(
    program.methods
      .reclaim()
      .accounts({
        sender: sender.publicKey,
        gift: unclaimed.gift,
        mint,
        vault: unclaimed.vault,
        senderToken: senderAta.address,
        tokenProgram: TOKEN_PROGRAM_ID,
      } as any)
      .rpc(),
    "ReclaimTooEarly",
  );
  ok("reclaim before 90 days fails with ReclaimTooEarly");

  // 8. Zero-amount gifts are refused.
  await expectError(createGift(0, 0), "ZeroAmount");
  ok("a zero-amount gift fails with ZeroAmount");

  console.log(`\n${passed} passed`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
