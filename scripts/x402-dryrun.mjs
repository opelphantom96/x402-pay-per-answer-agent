// x402-dryrun.mjs — DIAGNOSTIK (bukan pembayaran): uji alur x402 client terhadap
// endpoint CoinGecko ASLI dengan keypair FRESH TANPA DANA (0 SOL, 0 USDC).
// Yang diuji: 402 -> parse -> beforePayment -> bangun tx -> sign -> kirim payload.
// Hasil yang diharapkan: server/facilitator MENOLAK settlement karena dana tidak
// cukup — membuktikan jalur pembayaran mencapai server tanpa ada dana yang bergerak.
// JANGAN jalankan ini dengan keypair terdanai tanpa persetujuan eksplisit.
import dotenv from 'dotenv';
dotenv.config();
dotenv.config({ path: new URL('../../.env', import.meta.url).pathname });

import { getX402Client, spentTodayUsdc } from '../src/x402.js';
import { loadAgentKeypair } from '../src/wallet.js';

const kp = loadAgentKeypair();
console.log('Signer:', kp ? kp.publicKey.toBase58() : 'TIDAK ADA KEYPAIR');
console.log('Spent hari ini sebelum dry-run: $' + spentTodayUsdc());

const url = 'https://pro-api.coingecko.com/api/v3/x402/simple/price?ids=solana&vs_currencies=usd';
const client = getX402Client();
console.log('Client x402 dibuat (network: solana mainnet). Memanggil endpoint asli...');
try {
  const res = await client.fetch(url, { method: 'GET' });
  console.log('HTTP', res.status);
  const text = await res.text();
  console.log('Body (200 pertama):', text.slice(0, 200));
  console.log('DRY-RUN: server MENGEMBALIKAN DATA — pembayaran lolos (tidak diharapkan tanpa dana).');
} catch (err) {
  console.log('DRY-RUN error (diharapkan — dana tidak cukup):', err.message.slice(0, 500));
}
console.log('Spent hari ini sesudah dry-run: $' + spentTodayUsdc());
