// coingecko.js — client CoinGecko: mode key (Analyst) atau mode x402 (bayar).
// Satu pintu `request()`; pemanggil tidak perlu tahu mode pembayarannya.
import { CONFIG } from './config.js';
import { fetchPaid, probe402 } from './x402.js';

function buildUrl(path, params = {}) {
  const url = new URL(CONFIG.cgBase + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }
  return url.toString();
}

/**
 * Request data. Mengembalikan { data, via, costUsdc, receipt? }.
 * via: 'key' | 'x402'. Bila mode x402 gagal (mis. 402 tanpa opsi Solana),
 * otomatis fallback ke API key — dicatat di `fallback: true`.
 */
export async function request(path, params = {}) {
  const url = buildUrl(path, params);
  if (CONFIG.paymentMode === 'x402') {
    try {
      // Endpoint berbayar CoinGecko ada di bawah /x402 (402 terverifikasi
      // 11 Des 2026: amount 5000, USDC Solana). Tanpa prefix ini server
      // menjawab 401 key, bukan 402.
      const { data, receipt } = await fetchPaid(buildUrl('/x402' + path, params));
      return { data, via: 'x402', costUsdc: receipt.amountUsdc ?? 0.005, receipt };
    } catch (err) {
      if (!CONFIG.apiKey) throw err;
      console.warn(`[coingecko] x402 gagal (${err.message}) — fallback ke API key`);
      const res = await fetch(url, { headers: { 'x-cg-pro-api-key': CONFIG.apiKey } });
      if (!res.ok) throw new Error(`CoinGecko key fallback HTTP ${res.status}`);
      return { data: await res.json(), via: 'key', costUsdc: 0, fallback: true, fallbackReason: err.message };
    }
  }
  if (!CONFIG.apiKey) throw new Error('COINGECKO_API_KEY belum diset (.env).');
  const res = await fetch(url, { headers: { 'x-cg-pro-api-key': CONFIG.apiKey } });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`CoinGecko API HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return { data: await res.json(), via: 'key', costUsdc: 0 };
}

// --- Endpoint yang dipakai agen (semua tersedia juga lewat /x402/) ---
export const cg = {
  ping: () => request('/ping'),
  simplePrice: (ids, vs = 'usd') => request('/simple/price', {
    ids, vs_currencies: vs, include_24hr_change: true, include_market_cap: true, include_24hr_vol: true,
  }),
  trending: () => request('/search/trending'),
  // Trending pools Solana — tersedia di mode key DAN x402 (terverifikasi
  // 402 pada 11 Des 2026; /search/trending TIDAK ada di x402 -> 404).
  trendingPools: () => request('/onchain/networks/solana/trending_pools'),
  tokenPriceSolana: (addresses) => request(
    `/onchain/simple/networks/solana/token_price/${addresses}`,
    { include_market_cap: true, include_24hr_price_change: true },
  ),
  searchPools: (query, page = 1) => request('/onchain/search/pools', {
    query, network: 'solana', page,
  }),
  tokenData: (network, address) => request(
    `/onchain/networks/${network}/tokens/${address}`,
    { include: 'top_pools' },
  ),
  // Diagnostik: berapa harga x402 endpoint ini menurut server (tanpa bayar).
  probePrice: (path, params = {}) => probe402(buildUrl('/x402' + path, params)),
};

export { probe402 };
