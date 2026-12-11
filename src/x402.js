// x402.js — pembayaran CoinGecko x402 (USDC, Solana mainnet).
// Alur resmi: GET tanpa key -> 402 -> client bangun + sign transfer USDC ->
// kirim ulang dengan header PAYMENT-SIGNATURE -> data.
// Pengaman (fail-closed): beforePayment menolak bila payTo/asset/jumlah
// tidak cocok dengan nilai CoinGecko yang diobservasi, atau kuota harian habis.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { createX402Client } from 'x402-solana/client';
import { CONFIG } from './config.js';
import { loadAgentKeypair } from './wallet.js';

const LEDGER = new URL('../payments.log', import.meta.url).pathname;

function todayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD UTC
}

export function spentTodayUsdc() {
  if (!existsSync(LEDGER)) return 0;
  const today = todayKey();
  let total = 0;
  for (const line of readFileSync(LEDGER, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      const e = JSON.parse(line);
      if (e.date === today && e.status === 'paid') total += e.amountUsdc;
    } catch { /* abaikan baris rusak */ }
  }
  return total;
}

function logPayment(entry) {
  appendFileSync(LEDGER, JSON.stringify({ date: todayKey(), ts: new Date().toISOString(), ...entry }) + '\n');
}

export function readLedger(limit = 20) {
  if (!existsSync(LEDGER)) return [];
  const lines = readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean);
  return lines.slice(-limit).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

/**
 * Ambil persyaratan pembayaran dari respons 402 (tanpa membayar).
 * Mengembalikan daftar opsi yang diterima server (network/asset/amount/payTo).
 */
export async function probe402(url) {
  const res = await fetch(url, { method: 'GET' });
  if (res.status !== 402) {
    return { status: res.status, requiresPayment: false };
  }
  const header = res.headers.get('payment-required') || res.headers.get('x-payment-required');
  if (!header) return { status: 402, requiresPayment: true, options: [] };
  const decoded = JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
  return {
    status: 402,
    requiresPayment: true,
    options: (decoded.accepts || []).map((a) => ({
      scheme: a.scheme,
      network: a.network,
      amount: a.amount,
      amountUsdc: Number(a.amount) / 1e6,
      asset: a.asset,
      payTo: a.payTo,
      maxTimeoutSeconds: a.maxTimeoutSeconds,
    })),
  };
}

let client = null;

/** Client x402 dengan Keypair agen sebagai wallet. Hanya dibuat bila mode x402. */
export function getX402Client() {
  if (client) return client;
  const kp = loadAgentKeypair();
  if (!kp) {
    throw new Error('Mode x402 butuh AGENT_SOLANA_KEYPAIR (path keypair agen).');
  }
  client = createX402Client({
    // Keypair mentah TIDAK memenuhi WalletAdapter x402-solana (butuh
    // signTransaction async) — bungkus eksplisit. Secret tetap di proses ini.
    wallet: {
      publicKey: kp.publicKey,
      signTransaction: async (tx) => { tx.sign([kp]); return tx; },
    },
    network: CONFIG.x402.network,
    rpcUrl: CONFIG.rpcMainnet,
    amount: CONFIG.x402.maxAmountBaseUnits, // batas per request
    beforePayment: (req) => {
      // Fail-closed: tolak bila bukan CoinGecko Solana/USDC yang dikenal.
      if (req.payTo !== CONFIG.x402.payToSolana) {
        return { abort: true, reason: `payTo tidak dikenal: ${req.payTo}` };
      }
      if (req.asset !== CONFIG.x402.usdcMintSolana) {
        return { abort: true, reason: `asset bukan USDC Solana: ${req.asset}` };
      }
      if (BigInt(req.amount) > CONFIG.x402.maxAmountBaseUnits) {
        return { abort: true, reason: `amount ${req.amount} melebihi batas` };
      }
      if (spentTodayUsdc() + Number(req.amount) / 1e6 > CONFIG.x402.maxSpendUsdcPerDay) {
        return { abort: true, reason: 'kuota belanja x402 harian habis' };
      }
      return { abort: false };
    },
  });
  return client;
}

/**
 * GET dengan pembayaran x402 otomatis. Mengembalikan { data, receipt }.
 * receipt = { amountUsdc, network, asset, payTo, txSignature? }.
 * PENTING: ini dapat menyiarkan transaksi mainnet nyata bila wallet terdanai.
 * Jangan panggil tanpa persetujuan + dana (lihat architecture.md).
 */
export async function fetchPaid(url) {
  const c = getX402Client();
  const before = spentTodayUsdc();
  const res = await c.fetch(url, { method: 'GET' });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`x402 request gagal HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  // Bukti pembayaran: header respons + selisih ledger (client tidak selalu
  // mengembalikan signature; tx dicatat server CoinGecko + facilitator).
  const paymentResponse = res.headers.get('payment-response') || res.headers.get('x-payment-response');
  let receipt = { amountUsdc: 0.005, network: 'solana', payTo: CONFIG.x402.payToSolana };
  if (paymentResponse) {
    try {
      const pr = JSON.parse(Buffer.from(paymentResponse, 'base64').toString('utf8'));
      receipt = { ...receipt, ...pr };
    } catch { /* header bukan JSON base64 — pakai default */ }
  }
  logPayment({ status: 'paid', amountUsdc: receipt.amountUsdc, url, receipt });
  return { data, receipt, spentTodayUsdc: spentTodayUsdc() };
}
