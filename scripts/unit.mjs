// unit.mjs — unit test OFFLINE slice 2 (tanpa network, tanpa API key, tanpa dana).
// Menguji: routing intent agen, ekstraksi query pool, guard config x402,
// dan perilaku ledger saat belum ada pembayaran. Keluar non-zero bila gagal.
import { route } from '../src/agent.js';
import { CONFIG } from '../src/config.js';
import { spentTodayUsdc, readLedger } from '../src/x402.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

// --- Routing intent ---
let r = route('Berapa harga SOL dan BTC hari ini?');
check('route price SOL+BTC', r.intent === 'price' && r.params.ids.join(',') === 'solana,bitcoin', JSON.stringify(r));

r = route('Koin apa yang paling trending hari ini?');
check('route trending', r.intent === 'trending', JSON.stringify(r));

r = route('Cari pool pump di Solana');
check('route pools', r.intent === 'pools', JSON.stringify(r));
check('query pool bersih dari stopword', r.params.query === 'solana', `query="${r.params.query}"`);

r = route('Cari pool BONK di Solana');
check('query pool ambil nama token', r.params.query === 'BONK', `query="${r.params.query}"`);

r = route('Berapa harga token 4czwmiaoZJ1f3aLFunZaA994773pzcyRsPeD2S3bsuDa?');
check('route token dari alamat Solana', r.intent === 'token' && r.params.address === '4czwmiaoZJ1f3aLFunZaA994773pzcyRsPeD2S3bsuDa', JSON.stringify(r));

r = route('halo');
check('route default ke price SOL/BTC/ETH', r.intent === 'price' && r.params.ids.length === 3, JSON.stringify(r));

r = route('Harga ETH, XRP dan DOGE dong');
check('route price multi simbol', r.intent === 'price' && r.params.ids.join(',') === 'ethereum,ripple,dogecoin', JSON.stringify(r));

// --- Guard config x402 (nilai yang diobservasi dari respons 402 nyata) ---
check('config payTo allowlist', CONFIG.x402.payToSolana === '8XhngTRitTcUJMiaDJ6azw8GRSiFPpwhnmV3HYQLHUpL', CONFIG.x402.payToSolana);
check('config asset USDC Solana', CONFIG.x402.usdcMintSolana === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', CONFIG.x402.usdcMintSolana);
check('config cap per request $0,01 (10000 unit)', CONFIG.x402.maxAmountBaseUnits === 10_000n, String(CONFIG.x402.maxAmountBaseUnits));
check('config kuota harian $0,50', CONFIG.x402.maxSpendUsdcPerDay === 0.5, String(CONFIG.x402.maxSpendUsdcPerDay));
check('config network solana', CONFIG.x402.network === 'solana', CONFIG.x402.network);
check('config mode default key', CONFIG.paymentMode === 'key' || CONFIG.paymentMode === 'x402', CONFIG.paymentMode);
check('config polish default mati', CONFIG.llmPolish === false, String(CONFIG.llmPolish));

// --- Ledger: konsisten (boleh berisi bukti mainnet nyata) ---
check('ledger terbaca', Array.isArray(readLedger()), `len=${readLedger().length}`);
check('spent hari ini >= 0 dan kelipatan $0,005', spentTodayUsdc() >= 0 && Math.abs(spentTodayUsdc() / 0.005 - Math.round(spentTodayUsdc() / 0.005)) < 1e-9, `$${spentTodayUsdc()}`);

// --- Routing compare ---
r = route('Bandingkan SOL vs ETH');
check('route compare SOL vs ETH', r.intent === 'compare' && r.params.ids.join(',') === 'solana,ethereum', JSON.stringify(r));

console.log(failures === 0 ? '\nUNIT: SEMUA LOLOS' : `\nUNIT: ${failures} GAGAL`);
process.exit(failures === 0 ? 0 : 1);
