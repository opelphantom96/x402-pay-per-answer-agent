// server.js — HTTP server (Node murni, tanpa framework).
// GET  /            -> UI
// GET  /api/health -> status + mode pembayaran + saldo wallet agen (read-only)
// GET  /api/wallet -> alamat + saldo agent wallet (read-only)
// POST /api/ask    -> { question } -> jawaban agen + jejak biaya
// GET  /api/receipts -> 20 pembayaran x402 terakhir (tanpa secret)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { CONFIG, ATTRIBUTION } from './config.js';
import { ask } from './agent.js';
import { agentWalletSummary } from './wallet.js';
import { readLedger, spentTodayUsdc } from './x402.js';
import { cg } from './coingecko.js';
import { PROOF } from './proof.js';

const UI = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 10000) req.destroy(); });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(UI);
    }
    if (req.method === 'GET' && url.pathname === '/api/health') {
      const ping = await cg.ping().catch((e) => ({ error: e.message }));
      return json(res, 200, {
        ok: true,
        service: 'x402-pay-per-answer-agent',
        paymentMode: CONFIG.paymentMode,
        coingecko: ping?.data ?? ping,
        spentTodayUsdc: spentTodayUsdc(),
        maxSpendUsdcPerDay: CONFIG.x402.maxSpendUsdcPerDay,
        attribution: ATTRIBUTION,
      });
    }
    if (req.method === 'GET' && url.pathname === '/api/wallet') {
      return json(res, 200, await agentWalletSummary());
    }
    if (req.method === 'GET' && url.pathname === '/api/proof') {
      return json(res, 200, PROOF);
    }
    if (req.method === 'GET' && url.pathname === '/api/receipts') {
      return json(res, 200, { receipts: readLedger(20) });
    }
    if (req.method === 'POST' && url.pathname === '/api/ask') {
      const body = JSON.parse(await readBody(req) || '{}');
      const result = await ask(body.question || '');
      return json(res, 200, result);
    }
    return json(res, 404, { error: 'not found' });
  } catch (err) {
    console.error('[server]', err.message);
    return json(res, 500, { error: err.message });
  }
});

server.listen(CONFIG.port, () => {
  console.log(`x402 agent jalan di http://localhost:${CONFIG.port} (mode: ${CONFIG.paymentMode})`);
});
