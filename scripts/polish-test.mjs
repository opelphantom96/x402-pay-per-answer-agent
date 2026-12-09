// polish-test.mjs — uji satu kali polish LLM (TokenLab DeepSeek-V4.1-Flash, gratis).
// Menampilkan jawaban template vs hasil polish + validasi angka dipertahankan.
// Bila helper gagal, tes MELAPORKAN fallback (bukan gagal total) — polish
// memang dirancang fail-open; kegagalan helper tidak boleh memblokir agen.
import { ask } from '../src/agent.js';
import { polishAnswer, numbersPreserved } from '../src/llm.js';
import { CONFIG } from '../src/config.js';

if (!CONFIG.llmPolish) {
  console.log('TOKENLAB_POLISH bukan 1 — jalankan dengan: TOKENLAB_POLISH=1 node scripts/polish-test.mjs');
  process.exit(2);
}

const q = 'Berapa harga SOL dan BTC hari ini?';
const r = await ask(q);
console.log('--- template ---\n' + r.answer);
const p = await polishAnswer(q, r.answer);
console.log('\n--- polish ---');
console.log('polished:', p.polished, '| alasan:', p.reason, '| model:', p.model || '-', '| token:', p.tokens ?? '-');
console.log(p.answer);
console.log('\nangka dipertahankan:', numbersPreserved(r.answer, p.answer));
console.log(p.polished ? 'POLISH-TEST: LOLOS' : 'POLISH-TEST: FALLBACK KE TEMPLATE (agen tetap jalan)');
process.exit(0);
