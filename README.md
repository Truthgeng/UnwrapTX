# Unwrap: gifts that grow

Gift someone Bitcoin, gold, a slice of Apple stock or the S&P 500, priced in naira or their own currency. The gift stays locked on Solana until the day you pick, Christmas morning by default. When they unwrap it, they see what it was worth when you sent it, what it is worth today, and the chart in between. The link keeps working after it opens, so the gift keeps a reason to come back.

Built for **Long Tail**, the Coingecko API x Superteam hackathon on Solana (Consumer Apps track).

Live app (devnet): https://unwraptx.vercel.app · Demo video: https://x.com/heistruthx/status/2129803087212589477

> **Devnet demo.** Real Bitcoin, gold and stocks do not exist on devnet, so each gift is a test token Unwrap mints, pegged to the real asset's live Coingecko price. Every price, local-currency value and chart is real Coingecko data. The escrow, time lock and claims are real Solana transactions. On mainnet the only change is that the sender's payment buys the real asset through Jupiter instead of minting a test token.

![Home](docs/home.png)

## What it does

1. **Pick a gift**: six packs (Bitcoin, Gold xStock, Apple xStock, S&P 500 xStock, SOL, USDC) or any Solana token that passes a safety check.
2. **Type the amount in your currency**: naira, dollars, cedis, shillings, rand, pounds or euros. Unwrap converts at the live Coingecko price.
3. **Wrap it**: Christmas, birthday, New Year, thank you or just because. Add your name and a note.
4. **Choose when it opens**: Christmas morning, open now, any date, or 2 minutes (for trying the countdown).
5. **Send the link**: on WhatsApp or anywhere. The recipient sees a wrapped box and a countdown. The contents stay hidden until it opens.
6. **They unwrap it**: value then, value now, growth, chart. They can keep it in the link with no wallet, or claim it to any Solana wallet with no SOL needed.
7. **Share card**: "My Christmas gift grew 12%", made in the browser. It never shows the link.
8. **Your gifts dashboard**: how many gifts you sent, how many people you gifted, how many gifts you received and from how many people, and what it all is worth now against what it was worth when sent. Sent and Received tabs, copy-link, and "take it back" once a gift has sat unclaimed for 90 days.
9. **No wallet needed to try it**: a built-in demo wallet, topped up with a little devnet SOL by Unwrap, works for sending, claiming and the dashboard.
10. **Made for phones**: gift links show a preview card in WhatsApp and X, and an "Open in Phantom" button moves the gift from an in-app browser into Phantom.

| Send, with the mainnet preview | Unwrapped gift | Your gifts dashboard |
| --- | --- | --- |
| ![Send](docs/send.png) | ![Gift](docs/gift.png) | ![Dashboard](docs/dashboard.png) |

## How Coingecko API is used

Coingecko is the source of every number a sender or recipient sees. All calls run on the server; the key never reaches the browser.

| Feature | Endpoint |
| --- | --- |
| Pack prices in USD and local currency | `/simple/price` |
| Which local currencies to offer | `/simple/supported_vs_currencies` |
| Growth chart and value at send, for packs | `/coins/{id}/market_chart/range` (ids `bitcoin`, `gold-xstock`, `apple-xstock`, `sp500-xstock`, `solana`, `usd-coin`) |
| Any-token price and pools | `/onchain/networks/solana/tokens/{address}?include=top_pools` |
| Any-token safety check: GT Score, mint and freeze authority, top-10 holder share | `/onchain/networks/solana/tokens/{address}/info` |
| Any-token growth chart | `/onchain/networks/solana/pools/{pool}/ohlcv/{hour,day}` |
| USD to local currency for any-token gifts and dashboard totals | `/exchange_rates` |
| Logos for the test tokens' wallet metadata | `/coins/markets` |
| Mainnet preview: each asset's real Solana mint and decimals (cbBTC, GLDx, AAPLx, SPYx, USDC) | `/coins/{id}` (`detail_platforms.solana`) |

The safety check blocks a token unless it has at least $50,000 of pool liquidity and renounced mint and freeze authority. It also blocks tokens whose main pool is under 7 days old, whose top 10 wallets hold over 50%, or whose GT Score is under 40. Tokens that pass are labelled **High risk** for both sender and recipient. The rules, verdict and growth figures are Unwrap's own calculations, not Coingecko fields. Coingecko data is attributed next to the data on every screen that shows it ("Data provided by Coingecko", linked), and on-chain pool data is credited to GeckoTerminal, following Coingecko's attribution guide. The mainnet preview quote is credited to Jupiter, not Coingecko.

## How Solana is used

**Escrow program** (`programs/unwrap`, Anchor 1.2): `8oBtFSjfmns3RFB1enQwSxCGAectyfEzLQj41Nmwi8nM`

| Instruction | Signer | What it does |
| --- | --- | --- |
| `create_gift` | Sender | Moves the gift token into a vault owned by the Gift PDA; records the open time, the claim key and the USD value at send |
| `claim` | Gift link key (fee paid by Unwrap's relayer) | After the open time, sends the gift to any wallet; closes the vault and refunds its rent to the sender |
| `reclaim` | Sender | Returns an unclaimed gift 90 days after it opened |

- **The gift link is the key.** Each gift has a fresh keypair; its public key is stored on chain as the claim key and its secret sits after `#` in the link, so it never reaches the server.
- **One transaction to send.** The server prices the gift, creates the pegged test token if needed, and mints it to the sender. In the same transaction the sender pays the gift's value in devnet SOL (at the real SOL price) and deposits into escrow. The server signs as mint authority; the wallet signs the rest.
- **No SOL to claim.** A relayer key pays the claim fee and the recipient's token account rent. It never holds gifts.
- **Wallets**: Phantom and any Wallet Standard wallet through `@solana/wallet-adapter`, plus a built-in demo wallet (a browser-held devnet key, topped up with 0.1 devnet SOL with per-visitor and reserve caps).
- **Dashboard straight from chain**: `getProgramAccounts` with `memcmp` filters on the Gift account's `sender` and `recipient` fields.
- **Readable test tokens**: each test token gets Metaplex token metadata (for example "Bitcoin (Unwrap devnet)", BTC, with the Coingecko logo), so wallets don't show "Unknown Token".

## Going to mainnet

The escrow program, links, claims, dashboard and Coingecko pricing stay as they are. Two things change:

1. **Real assets instead of test tokens.** At send, the sender's SOL or USDC is swapped into the real token through Jupiter in the same transaction, and that token goes into escrow:
   - Bitcoin: cbBTC (Coinbase wrapped BTC on Solana)
   - Gold, Apple, S&P 500: the Backed xStock tokens (GLDx, AAPLx, SPYx)
   - SOL, USDC and approved Solana tokens: the token itself
   The send screen already shows this path as a read-only **mainnet preview**: a live Jupiter quote (`lite-api.jup.ag/swap/v1/quote`) for what the same amount of SOL would buy of the real token, using the mint Coingecko lists for it. Nothing is swapped.
2. **No demo wallet and no faucet top-ups.** Senders use their own wallet. The relayer still pays claim fees, funded from a small send fee.

## Tests

- `npm test` (repo root): 8 program tests on a local validator. They cover the lock, an early claim, a wrong link key, a claim to a wallet with zero SOL, a second claim, open-now gifts, an early reclaim and a zero amount.
- `web/tests/e2e.ts`: 15 end-to-end checks through the real API routes and program, against a Coingecko stand-in that returns the same response shapes. They cover sending, hidden contents before opening, the growth story, claiming, a blocked token refused server-side, a BONK gift, My gifts and the demo cap.

```bash
solana-test-validator --reset --bpf-program 8oBtFSjfmns3RFB1enQwSxCGAectyfEzLQj41Nmwi8nM target/deploy/unwrap.so
npm test                         # program tests
cd web && npm run build && npx tsx tests/e2e.ts
```

Checks against the live site and the devnet program (run from `web`):

- `npx tsx tests/live.ts <sender-keypair.json>`: sends, opens and claims a real devnet gift through the deployed site. The sender needs about 0.1 devnet SOL.
- `npx tsx tests/demo-gift.ts <sender-keypair.json> <asset> <naira> <open-in-minutes> [from] [note]`: sends one real devnet gift and prints its full link.
- `node tests/ui-live.mjs [outdir]`: browser walk-through with the demo wallet on a phone-sized screen: send a gift, check the dashboard, open and claim it.
- `npx tsx tests/demo-server.ts`: runs the app on the local validator with the Coingecko stand-in and prints sample gift links, for screenshots without devnet or an API key.

## Run it

### 1. Deploy the program to devnet (once)

```bash
sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"     # Solana CLI
solana config set --url devnet
solana-keygen new                                                 # your deploy wallet
# Get 3 devnet SOL at https://faucet.solana.com (the deploy uses about 1.5)
solana program deploy target/deploy/unwrap.so --program-id target/deploy/unwrap-keypair.json
```

`target/deploy/unwrap.so` and `unwrap-keypair.json` are not in git: get them from a build (`anchor build`) or from the release files.

### 2. Run the app

```bash
cd web
npm install
cp .env.example .env.local        # add your Coingecko key
npm run setup-devnet              # creates the server key, prints the two env lines
# fund the printed address at https://faucet.solana.com
npm run dev                       # http://localhost:3000
```

`setup-devnet` saves the server key to `web/authority.json`. That file is gitignored: keep it on your machine and only paste its values into `.env.local` or Vercel. `JUPITER_API_KEY` is optional; without it the mainnet preview uses Jupiter's keyless lite endpoint.

Set Phantom to devnet (Settings, Developer settings, Testnet mode) and get devnet SOL to send a gift.

### 3. Deploy to Vercel

Import the repo, set the root directory to `web`, and add the variables from `.env.example`.

## Design

Unwrap follows the Long Tail hackathon look, with colours taken from each brand's own site:

- **Page**: the Long Tail grid (#FBF9F7 ground, #F0EDEA 60px grid), navy ink #020817, JetBrains Mono labels and the prize yellow #FAD84B.
- **Coingecko** (coingecko.com): green #4BCC00 with deep green #19412D text for actions and prices, lime tints #E8FCC9 and #A6EF5F, red #FF3A33 for losses and the Christmas ribbon. Inter type.
- **Solana** (solana.com): night #0D0C11 with a lavender #CA9FF5 to mint #55E9AB edge for everything on chain: the lock, the escrow, the countdown.

Christmas touches: trees, a night band with a tree photo, and a confetti burst when a gift opens. Unwrap keeps its own name and mark (favicon, Apple touch icon and the logo on link preview cards); Coingecko appears only as the data credit. Respects `prefers-reduced-motion`.

## Not financial advice

Unwrap is a hackathon demo on Solana devnet. Prices come from Coingecko; growth figures and safety verdicts are Unwrap's calculations.
