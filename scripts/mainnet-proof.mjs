// mainnet-proof.mjs — bukti pembayaran x402 mainnet nyata (disetujui user
// 11 Des 2026: beberapa request demo saja, $0,005/request).
// Jalankan: PAYMENT_MODE=x402 AGENT_SOLANA_KEYPAIR=... node scripts/mainnet-proof.mjs
import { ask } from '../src/agent.js';
import { agentWalletSummary } from '../src/wallet.js';
import { readLedger } from '../src/x402.js';

const QUESTIONS = [
  'Bandingkan SOL vs ETH',
  'Koin apa yang trending?',
  'Cari pool BONK di Solana',
];

console.log('wallet before', JSON.stringify(await agentWalletSummary()));
for (const q of QUESTIONS) {
  const r = await ask(q);
  console.log('\nQ:', q);
  console.log(r.answer);
  console.log('calls', JSON.stringify(r.calls));
  console.log('totalCostUsdc', r.totalCostUsdc, 'paidOnchain', r.paidOnchain);
}
console.log('\nwallet after', JSON.stringify(await agentWalletSummary()));
console.log('ledger', JSON.stringify(readLedger(10), null, 1));
