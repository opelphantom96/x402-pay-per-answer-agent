# x402 Pay-Per-Answer Agent — CoinGecko Long Tail Hackathon (Track AI Agents)

Agen menjawab pertanyaan pasar kripto dan membayar tiap request data CoinGecko
lewat **x402 ($0,005 USDC/request, Solana)** dari wallet-nya sendiri — tanpa API
key. Struk pembayaran onchain ditampilkan di tiap jawaban. Fallback otomatis ke
API key Analyst bila x402 tidak tersedia.

> **Status slice 2 (8 Des 2026, ~18:30 WIB):** unit test offline + dry-run
> devnet (bukti instruksi transfer USDC $0,005 tanpa dana/broadcast) +
> polish LLM opsional via TokenLab DeepSeek-V4.1-Flash (fail-open, default
> mati) + config deploy Render + naskah video demo. Lihat
> `../progress-20261208-build.md`. Server lokal jalan end-to-end (mode key).
> Alur x402 lengkap sampai signing; broadcast pembayaran mainnet menunggu
> persetujuan + dana. Devnet onchain penuh TERBLOKIR: faucet RPC 410 Gone;
> faucet web butuh login GitHub + captcha (user-side) — lihat DEPLOY.md.

## Jalankan

```bash
cp .env.example .env   # isi COINGECKO_API_KEY
npm install
npm start              # http://localhost:8787
```

Mode x402 (butuh wallet terdanai — JANGAN tanpa persetujuan):

```bash
PAYMENT_MODE=x402 AGENT_SOLANA_KEYPAIR=/path/ke/keypair.json npm start
```

## Uji

```bash
npm run smoke    # key ping, 402 probe, jawaban agen, ledger
npm run unit     # unit test offline (routing, guard config, ledger) — tanpa network
npm run devnet-dryrun  # bukti instruksi transfer USDC $0,005 (tanpa dana/broadcast)
npm run devnet   # bukti aksi onchain di devnet (TERBLOKIR: faucet RPC 410 Gone)
TOKENLAB_POLISH=1 npm run polish-test  # polish LLM TokenLab (gratis, fail-open)
```

## Deploy

Lihat `DEPLOY.md` + `render.yaml` (Render free tier, tanpa kartu).
Naskah video demo: `demo-video-script.md`.

## Endpoint

- `POST /api/ask` — `{ "question": "Berapa harga SOL hari ini?" }`
- `GET /api/health` — status + mode + CoinGecko ping
- `GET /api/wallet` — alamat + saldo wallet agen (read-only)
- `GET /api/receipts` — 20 pembayaran x402 terakhir

## Atribusi

Data by Coingecko API
