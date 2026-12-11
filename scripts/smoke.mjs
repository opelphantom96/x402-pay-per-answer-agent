// smoke.mjs — smoke test end-to-end slice 1 (TANPA dana asli, TANPA broadcast).
// 1) CoinGecko ping + harga via API key (live)
// 2) Probe 402 x402 (tanpa bayar) — verifikasi opsi Solana + harga $0,005
// 3) Agen menjawab 2 pertanyaan (price + trending) via mode key
// 4) Ledger x402 masih 0 (tidak ada pembayaran terjadi)
// Keluar non-zero bila ada asersi gagal.
import dotenv from 'dotenv';
dotenv.config();
dotenv.config({ path: new URL('../../.env', import.meta.url).pathname });

import { cg, probe402 } from '../src/coingecko.js';
import { ask } from '../src/agent.js';
import { spentTodayUsdc } from '../src/x402.js';
import { CONFIG } from '../src/config.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

const ping = await cg.ping();
check('CoinGecko ping (key)', ping.data?.gecko_says?.includes('To the Moon'), JSON.stringify(ping.data));

const price = await cg.simplePrice('solana,bitcoin');
const sol = price.data?.solana?.usd;
check('Harga SOL live via key', typeof sol === 'number' && sol > 0, `SOL=$${sol} (via ${price.via})`);

const probe = await probe402('https://pro-api.coingecko.com/api/v3/x402/simple/price?ids=solana&vs_currencies=usd');
const solOpt = (probe.options || []).find((o) => o.network.startsWith('solana'));
check('x402 402 challenge', probe.status === 402 && probe.requiresPayment === true, `HTTP ${probe.status}`);
check('x402 opsi Solana $0,005', !!solOpt && solOpt.amountUsdc === 0.005 && solOpt.asset === CONFIG.x402.usdcMintSolana,
  solOpt ? `amount=${solOpt.amount} asset=${solOpt.asset.slice(0, 8)}… payTo=${solOpt.payTo.slice(0, 8)}…` : 'tidak ada opsi Solana');
check('x402 payTo sesuai allowlist', solOpt?.payTo === CONFIG.x402.payToSolana, solOpt?.payTo || '');

const a1 = await ask('Berapa harga SOL dan BTC hari ini?');
check('Agen jawab price', a1.intent === 'price' && a1.answer.includes('SOLANA') && a1.calls[0].via === 'key',
  `intent=${a1.intent} via=${a1.calls[0].via} cost=$${a1.totalCostUsdc}`);
console.log('--- jawaban price ---\n' + a1.answer);

const a2 = await ask('Koin apa yang paling trending hari ini?');
check('Agen jawab trending', a2.intent === 'trending' && (a2.data?.pools?.length || 0) > 0,
  `intent=${a2.intent} pools=${a2.data?.pools?.length || 0}`);
console.log('--- jawaban trending (baris 1) ---\n' + a2.answer.split('\n')[1]);

check('Smoke tidak menambah pembayaran (mode key)', a1.totalCostUsdc === 0 && a2.totalCostUsdc === 0, `spentToday=$${spentTodayUsdc()}`);

console.log(failures === 0 ? '\nSMOKE: SEMUA LOLOS' : `\nSMOKE: ${failures} GAGAL`);
process.exit(failures === 0 ? 0 : 1);
