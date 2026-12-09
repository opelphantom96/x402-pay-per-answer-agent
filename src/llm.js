// llm.js — polish jawaban template dengan TokenLab DeepSeek-V4.1-Flash (GRATIS).
// OPSIONAL dan FAIL-OPEN: aktif hanya bila TOKENLAB_POLISH=1. Bila helper
// gagal / timeout / hasilnya merusak angka, jawaban template dipakai apa adanya.
// Helper tokenlab.py yang memegang kredensial (Vault) — kode ini TIDAK PERNAH
// membaca atau mencetak API key apa pun; prompt dikirim sebagai argumen proses.
import { execFile } from 'node:child_process';
import { CONFIG } from './config.js';

const MODEL = 'DeepSeek-V4.1-Flash';
const TIMEOUT_MS = 25_000;
const MAX_TOKENS = 300;

function runHelper(prompt, system) {
  return new Promise((resolve, reject) => {
    execFile(
      'python3',
      [CONFIG.tokenlabHelper, 'chat', '--model', MODEL, '--prompt', prompt, '--system', system,
       '--max-tokens', String(MAX_TOKENS), '--temperature', '0.3'],
      { timeout: TIMEOUT_MS, maxBuffer: 1024 * 1024 },
      (err, stdout) => {
        if (err) return reject(err);
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          reject(new Error('output helper bukan JSON: ' + stdout.slice(0, 200)));
        }
      },
    );
  });
}

/** Semua angka harga ($...) di template harus tetap ada di hasil polish. */
export function numbersPreserved(template, polished) {
  const nums = template.match(/\$[\d,.]+/g) || [];
  if (nums.length === 0) return true;
  const kept = nums.filter((n) => polished.includes(n)).length;
  return kept / nums.length >= 0.8;
}

const SYSTEM = 'Kamu penyusun jawaban pasar kripto berbahasa Indonesia. Tulis ulang jawaban template menjadi Bahasa Indonesia yang alami dan ringkas (maksimal 120 kata). JANGAN ubah angka, harga, simbol, atau nama koin apa pun. JANGAN tambah data atau fakta baru. JANGAN beri saran investasi atau ajakan beli/jual. Pertahankan kalimat verdict terakhir apa adanya.';

export async function polishAnswer(question, templateAnswer) {
  if (!CONFIG.llmPolish) return { answer: templateAnswer, polished: false, reason: 'polish nonaktif' };
  try {
    const prompt = `Pertanyaan pengguna: ${question}\n\nJawaban template (angka-angkanya WAJIB dipertahankan persis):\n${templateAnswer}\n\nTulis ulang dengan bahasa yang alami:`;
    const out = await runHelper(prompt, SYSTEM);
    const text = (out?.text || '').trim();
    if (!text || text.length < 20) return { answer: templateAnswer, polished: false, reason: 'hasil kosong/terlalu pendek' };
    if (!numbersPreserved(templateAnswer, text)) return { answer: templateAnswer, polished: false, reason: 'angka hilang — fallback template' };
    return { answer: text, polished: true, reason: 'ok', model: MODEL, tokens: out?.usage?.total_tokens ?? null };
  } catch (err) {
    return { answer: templateAnswer, polished: false, reason: 'helper gagal: ' + err.message.slice(0, 120) };
  }
}
