# x402 Pay-Per-Answer Agent — CoinGecko Long Tail Hackathon (Track AI Agents)

An agent that answers crypto market questions and **pays for its own data**:
each CoinGecko request is paid via **x402 — $0.005 USDC on Solana mainnet,
no API key** — from the agent's own wallet, with the onchain receipt shown
next to every answer. Automatic fallback to an Analyst API key when x402 is
unavailable.

**Live demo:** https://x402-pay-per-answer-agent-production.up.railway.app/
(key mode for the public demo; mainnet proof below)
**Demo video:** https://youtu.be/OUQPEfiO9Ww

## Mainnet proof (11 Dec 2026, Solana — all finalized, verify on Solscan)

Agent wallet: `6EEPet4KQ6PHHsLn5kVJrsjfnmp9p8xKwD1QHNY13Mnw`
CoinGecko x402 payee: `8XhngTRitTcUJMiaDJ6azw8GRSiFPpwhnmV3HYQLHUpL`

| Step | Detail | Tx |
|---|---|---|
| Funding | 0.0505873 SOL received | `4WYdhQJW1micbddvS8UUcobvsXCFvfhMYzBHerkxRWdADpcJaXT51nqwtFWrgwCXhsppnKTK8AvgesVi8TtkcfWG` |
| Swap | 0.0176 SOL → 1.005416 USDC via Jupiter (Byreal route, 0% impact) | `4w3pqP7pSKu8Dc2yNjddAXvdTuAD4yd9D5B5VwXVCFHxtthnTRZLsXKCGwVYY8o4nocd5qnvRdBf8Q4Myx7nHN6b` |
| x402 payment | $0.005 — “Berapa harga SOL sekarang?” (`/x402/simple/price`) | `3S4oUskXnvEtoAzcyuYMSHZ8ZxzaYmJE8CmwniyushB1ipjFMMDe1cfAsx27hrYF5dqhS1DfyRK75nnpdFUVpyy1` |
| x402 payment | $0.005 — “Bandingkan SOL vs ETH” (`/x402/simple/price`) | `3w3HPUk6fVuumYHpTnAqfa2kac5UZocgFfFpmBfyMRP9UVGHtQz3Vc3g68yT96pqGXs3tcZyNrRXFXrB5ei83QUG` |
| x402 payment | $0.005 — “Koin apa yang trending?” (`/x402/onchain/networks/solana/trending_pools`) | `47BRiTLXGvD2Mnfc1swq1RHZYSqR8mDu8xTLXPGcKYuurknfvxKutZHmcqSCYub75s9pEoGnUtD58a9gmYpkyqjp` |
| x402 payment | $0.005 — “Cari pool BONK di Solana” (`/x402/onchain/search/pools`) | `25UaZLCF5QEjCvsnoattCHWwHPhTC55oPaSc9JMqAvp7M2EBPNxMS3bMGqrjsFUiiZETjtgAvgQtYBDxiahhpTHd` |

Balances after: 0.032227825 SOL · 0.985416 USDC. Total spent on data: $0.02.
Machine-readable copy: `GET /api/proof` (source: `src/proof.js`).

## What it does

Ask in Indonesian or English; deterministic intent routing picks the data:

- **Price** — “Berapa harga SOL, BTC, ETH?” → `/simple/price` + momentum verdict
- **Compare** — “Bandingkan SOL vs ETH” → side-by-side price/24h/mcap/volume,
  strongest momentum + largest market cap called out
- **Trending** — “Koin apa yang trending?” → Solana trending pools
  (`/onchain/networks/solana/trending_pools`, x402-enabled)
- **Pools** — “Cari pool BONK di Solana” → `/onchain/search/pools`
- **Token** — paste a Solana address → onchain token price

Every answer ends with a data-driven verdict (not investment advice) and a
cost trace: endpoint, via key/x402, cost, and the payment receipt with a
Solscan link when paid onchain.

## Safety design (fail-closed)

- `beforePayment` hook rejects any 402 whose payee/asset/amount does not match
  the observed CoinGecko Solana USDC terms (allowlist), caps each request at
  $0.01 and daily x402 spend at $0.50.
- The agent keypair is read from a local path env var, never printed, never
  committed; the public demo runs in key mode with no wallet attached.
- Payments are logged to `payments.log` (gitignored) with full receipts.

## Run

```bash
cp .env.example .env   # set COINGECKO_API_KEY
npm install
npm start              # http://localhost:8787
```

x402 mode (funded wallet required):

```bash
PAYMENT_MODE=x402 AGENT_SOLANA_KEYPAIR=/path/to/keypair.json npm start
node scripts/mainnet-proof.mjs   # 3 paid demo questions, receipts printed
```

## Test

```bash
npm run unit    # offline unit tests (routing, x402 guards, ledger) — 18 checks
npm run smoke   # live key ping, 402 probe, agent answers — 8 checks, $0 spent
```

## Endpoints

- `POST /api/ask` — `{ "question": "Bandingkan SOL vs ETH" }`
- `GET /api/health` — status + payment mode + CoinGecko ping
- `GET /api/wallet` — agent wallet address + balances (read-only)
- `GET /api/receipts` — last 20 x402 payments from the local ledger
- `GET /api/proof` — verified mainnet proof (funding, swap, payments)

## Attribution

Data by Coingecko API
