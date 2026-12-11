// agent.js — tanya (Bahasa Indonesia / English) -> intent -> data -> jawaban.
// Slice 1: routing rule-based deterministik + template jawaban. Tanpa LLM.
// Lensa judging "turns data into decisions": tiap jawaban menutup dengan
// verdict singkat dari data (bukan saran investasi).
import { cg } from './coingecko.js';
import { ATTRIBUTION } from './config.js';
import { polishAnswer } from './llm.js';

const SYMBOL_TO_ID = {
  btc: 'bitcoin', bitcoin: 'bitcoin',
  eth: 'ethereum', ethereum: 'ethereum',
  sol: 'solana', solana: 'solana',
  usdc: 'usd-coin', usdt: 'tether',
  bonk: 'bonk', jup: 'jupiter', ray: 'raydium', wif: 'dogwifcoin',
  doge: 'dogecoin', xrp: 'ripple', ada: 'cardano', link: 'chainlink',
  sui: 'sui', near: 'near', avax: 'avalanche-2', dot: 'polkadot',
  pepe: 'pepe', shib: 'shiba-inu', ton: 'the-open-network',
};

function detectSymbols(q) {
  const found = [];
  for (const token of q.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)) {
    const id = SYMBOL_TO_ID[token];
    if (id && !found.includes(id)) found.push(id);
  }
  return found;
}

function detectAddress(q) {
  const m = q.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/);
  return m ? m[0] : null;
}

export function route(question) {
  const q = question.toLowerCase();
  const address = detectAddress(question);
  if (/\b(trending|tren|ramai|panas|hot|viral)\b/.test(q)) {
    return { intent: 'trending', params: {} };
  }
  if (/\b(pool|kolam|pump|raydium|orca)\b/.test(q) || (/\bcari\b/.test(q) && address === null)) {
    // Ambil kata kunci token dari pertanyaan; buang kata intent/stopword.
    const STOP = new Set(['cari', 'pool', 'kolam', 'pump', 'raydium', 'orca', 'di', 'yang', 'paling', 'top', 'teratas', 'untuk', 'dan', 'solana']);
    const query = question.replace(/[^a-zA-Z0-9 ]/g, ' ').split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w.toLowerCase())).slice(-3).join(' ') || 'solana';
    return { intent: 'pools', params: { query } };
  }
  if (address) {
    return { intent: 'token', params: { address } };
  }
  const ids = detectSymbols(q);
  if (ids.length >= 2 && /\b(banding|bandingkan|compare|vs|versus|lawan|mana yang)\b/.test(q)) {
    return { intent: 'compare', params: { ids } };
  }
  return { intent: 'price', params: { ids: ids.length ? ids : ['solana', 'bitcoin', 'ethereum'] } };
}

const fmtUsd = (n) => (n === null || n === undefined ? '—' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 6 : 2 }));
const fmtPct = (n) => (n === null || n === undefined ? '—' : `${Number(n) > 0 ? '+' : ''}${Number(n).toFixed(2)}%`);

function verdict(change) {
  if (change === null || change === undefined) return 'Perubahan 24 jam tidak tersedia.';
  if (change > 5) return 'Momentum 24 jam sangat kuat (naik >5%).';
  if (change > 0) return 'Tren 24 jam menguat (naik).';
  if (change < -5) return 'Tekanan jual 24 jam sangat kuat (turun >5%).';
  if (change < 0) return 'Tren 24 jam melemah (turun).';
  return 'Harga relatif datar 24 jam terakhir.';
}

/**
 * Jawab satu pertanyaan. Mengembalikan objek lengkap untuk API + UI.
 * calls: jejak tiap request data (endpoint, via key/x402, biaya, receipt).
 */
export async function ask(question) {
  const q = (question || '').trim();
  if (!q) throw new Error('Pertanyaan kosong.');
  const { intent, params } = route(q);
  const calls = [];
  let answer = '';
  let data = null;

  if (intent === 'price') {
    const r = await cg.simplePrice(params.ids.join(','));
    calls.push({ endpoint: '/simple/price', via: r.via, costUsdc: r.costUsdc, receipt: r.receipt || null });
    data = r.data;
    const lines = params.ids.map((id) => {
      const d = r.data[id];
      if (!d) return `• ${id}: data tidak ditemukan.`;
      return `• ${id.toUpperCase()}: ${fmtUsd(d.usd)} (24j ${fmtPct(d.usd_24h_change)}, mcap ${fmtUsd(d.usd_market_cap)})`;
    });
    const changes = params.ids.map((id) => r.data[id]?.usd_24h_change).filter((x) => x !== undefined);
    const avg = changes.length ? changes.reduce((a, b) => a + b, 0) / changes.length : null;
    answer = `Harga saat ini:\n${lines.join('\n')}\n${verdict(avg)}`;
  } else if (intent === 'compare') {
    const r = await cg.simplePrice(params.ids.join(','));
    calls.push({ endpoint: '/simple/price', via: r.via, costUsdc: r.costUsdc, receipt: r.receipt || null });
    data = r.data;
    const rows = params.ids.map((id) => ({ id, d: r.data[id] })).filter((x) => x.d);
    const lines = rows.map(({ id, d }) =>
      `• ${id.toUpperCase()}: ${fmtUsd(d.usd)} (24j ${fmtPct(d.usd_24h_change)}, mcap ${fmtUsd(d.usd_market_cap)}, vol 24j ${fmtUsd(d.usd_24h_vol)})`);
    const byChange = [...rows].sort((a, b) => (b.d.usd_24h_change ?? -1e9) - (a.d.usd_24h_change ?? -1e9));
    const byMcap = [...rows].sort((a, b) => (b.d.usd_market_cap ?? 0) - (a.d.usd_market_cap ?? 0));
    answer = `Perbandingan ${params.ids.map((i) => i.toUpperCase()).join(' vs ')}:\n${lines.join('\n')}\n`
      + `Momentum 24j terkuat: ${byChange[0].id.toUpperCase()} (${fmtPct(byChange[0].d.usd_24h_change)}). `
      + `Market cap terbesar: ${byMcap[0].id.toUpperCase()} (${fmtUsd(byMcap[0].d.usd_market_cap)}).`;
  } else if (intent === 'trending') {
    // Trending pools Solana: jalan di mode key dan x402 (search/trending
    // tidak tersedia lewat x402).
    const r = await cg.trendingPools();
    calls.push({ endpoint: '/onchain/networks/solana/trending_pools', via: r.via, costUsdc: r.costUsdc, receipt: r.receipt || null });
    const pools = (r.data.data || []).slice(0, 5);
    data = { pools };
    const lines = pools.map((p, i) => {
      const a = p.attributes;
      return `${i + 1}. ${a.name} — harga ${fmtUsd(a.base_token_price_usd)} (24j ${fmtPct(a.price_change_percentage?.h24)}), volume 24j ${fmtUsd(a.volume_usd?.h24)}, likuiditas ${fmtUsd(a.reserve_in_usd)}`;
    });
    answer = pools.length
      ? `Pool Solana paling trending di CoinGecko saat ini:\n${lines.join('\n')}\n${verdict(pools[0].attributes.price_change_percentage?.h24)}`
      : 'Data trending pools Solana tidak tersedia saat ini.';
  } else if (intent === 'token') {
    const r = await cg.tokenPriceSolana(params.address);
    calls.push({ endpoint: `/onchain/simple/networks/solana/token_price/${params.address}`, via: r.via, costUsdc: r.costUsdc, receipt: r.receipt || null });
    const d = r.data[params.address.toLowerCase()] || Object.values(r.data)[0];
    data = r.data;
    answer = d
      ? `Token Solana ${params.address}:\n• Harga: ${fmtUsd(d.usd_price ?? d.price)}\n• Perubahan 24j: ${fmtPct(d.usd_24h_change ?? d['24h_price_change'])}${d.usd_market_cap ? `\n• Market cap: ${fmtUsd(d.usd_market_cap)}` : ''}\n${verdict(d.usd_24h_change ?? d['24h_price_change'])}`
      : `Token ${params.address} tidak ditemukan di jaringan Solana (cek alamatnya).`;
  } else if (intent === 'pools') {
    const r = await cg.searchPools(params.query);
    calls.push({ endpoint: '/onchain/search/pools', via: r.via, costUsdc: r.costUsdc, receipt: r.receipt || null });
    const pools = (r.data.data || []).slice(0, 5);
    data = { pools };
    const lines = pools.map((p, i) => {
      const a = p.attributes;
      return `${i + 1}. ${a.name} — harga ${fmtUsd(a.base_token_price_usd)} (24j ${fmtPct(a.price_change_percentage?.h24)}), volume 24j ${fmtUsd(a.volume_usd?.h24)}`;
    });
    answer = pools.length
      ? `Pool Solana teratas untuk "${params.query}":\n${lines.join('\n')}`
      : `Tidak ada pool Solana yang cocok dengan "${params.query}".`;
  }

  const totalCost = calls.reduce((a, c) => a + (c.costUsdc || 0), 0);
  // Polish LLM opsional (TOKENLAB_POLISH=1); gagal = template tetap dipakai.
  const polished = await polishAnswer(q, answer);
  return {
    question: q,
    intent,
    answer: polished.answer,
    answerTemplate: answer,
    polished: polished.polished,
    polishNote: polished.reason,
    polishModel: polished.model || null,
    data,
    calls,
    totalCostUsdc: totalCost,
    paidOnchain: totalCost > 0,
    attribution: ATTRIBUTION,
  };
}
