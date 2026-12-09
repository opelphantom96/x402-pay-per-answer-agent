// Config — dibaca dari environment.
// .env dicari di repo ini dulu, lalu di ~/workspace/coingecko-long-tail/.env
// (tempat key Analyst tersimpan). JANGAN commit .env berisi nilai asli.
import dotenv from 'dotenv';
dotenv.config();
dotenv.config({ path: new URL('../../.env', import.meta.url).pathname });

export const CONFIG = {
  // CoinGecko
  cgBase: 'https://pro-api.coingecko.com/api/v3',
  apiKey: process.env.COINGECKO_API_KEY || '',
  // PAYMENT_MODE: 'key' (default, Analyst key) | 'x402' (bayar USDC Solana)
  paymentMode: (process.env.PAYMENT_MODE || 'key').toLowerCase(),
  // Solana
  rpcMainnet: process.env.SOLANA_RPC_MAINNET || 'https://api.mainnet-beta.solana.com',
  rpcDevnet: process.env.SOLANA_RPC_DEVNET || 'https://api.devnet.solana.com',
  agentKeypairPath: process.env.AGENT_SOLANA_KEYPAIR || '',
  // x402 — nilai payTo/asset diobservasi dari respons 402 nyata 8 Des 2026.
  // Bila 402 menyajikan payTo/asset lain, pembayaran DITOLAK (beforePayment).
  x402: {
    usdcMintSolana: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    payToSolana: '8XhngTRitTcUJMiaDJ6azw8GRSiFPpwhnmV3HYQLHUpL',
    // Harga otoritatif selalu dari respons 402; ini hanya batas keamanan.
    maxAmountBaseUnits: 10_000n, // $0,01 USDC (harga observasi $0,005 = 5000)
    maxSpendUsdcPerDay: Number(process.env.MAX_X402_SPEND_USDC_PER_DAY || '0.50'),
    network: 'solana',
  },
  // Server
  port: Number(process.env.PORT || '8787'),
  // LLM (opsional, tahap berikut): TokenLab DeepSeek gratis via helper.
  // Polish jawaban aktif hanya bila TOKENLAB_POLISH=1; default mati (template).
  llmPolish: process.env.TOKENLAB_POLISH === '1',
  tokenlabHelper: process.env.TOKENLAB_HELPER
    || '/home/hatch/workspace/custom-connectors/custom.amd-tokenlab/bin/tokenlab.py',
};

export const ATTRIBUTION = 'Data by Coingecko API';
