// swap-sol-usdc.mjs — tukar SOL -> tepat ~1 USDC via Jupiter (rute termurah).
// Disetujui user 11 Des 2026: swap ke 1 USDC + beberapa pembayaran x402 demo.
// Keypair dibaca dari AGENT_SOLANA_KEYPAIR; secret tidak pernah dicetak.
import { readFileSync } from 'node:fs';
import { Connection, Keypair, VersionedTransaction } from '@solana/web3.js';

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const TARGET_USDC = 1_000_000; // 1 USDC (6 desimal)
const JUP = 'https://lite-api.jup.ag/swap/v1';

const kpPath = process.env.AGENT_SOLANA_KEYPAIR;
if (!kpPath) throw new Error('AGENT_SOLANA_KEYPAIR belum diset');
const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(kpPath, 'utf8'))));
const conn = new Connection('https://api.mainnet-beta.solana.com', 'confirmed');

async function quote(amountLamports) {
  const u = `${JUP}/quote?inputMint=${SOL_MINT}&outputMint=${USDC_MINT}&amount=${amountLamports}&slippageBps=50`;
  const r = await fetch(u);
  if (!r.ok) throw new Error(`Jupiter quote HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const balBefore = await conn.getBalance(kp.publicKey);
console.log('wallet', kp.publicKey.toBase58());
console.log('SOL before', balBefore / 1e9);

// Cari input SOL terkecil yang menghasilkan >= 1 USDC (quote ExactIn).
let lamports = 17_600_000;
let q = await quote(lamports);
while (Number(q.outAmount) < TARGET_USDC) {
  lamports = Math.ceil(lamports * (TARGET_USDC / Number(q.outAmount)) * 1.002);
  q = await quote(lamports);
}
console.log('quote in SOL', lamports / 1e9, 'out USDC', Number(q.outAmount) / 1e6,
  'impact%', q.priceImpactPct, 'route', q.routePlan?.map((r) => r.swapInfo.label).join('+'));

const swapRes = await fetch(`${JUP}/swap`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    quoteResponse: q,
    userPublicKey: kp.publicKey.toBase58(),
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: 'auto',
  }),
});
if (!swapRes.ok) throw new Error(`Jupiter swap HTTP ${swapRes.status}: ${(await swapRes.text()).slice(0, 300)}`);
const { swapTransaction } = await swapRes.json();
const tx = VersionedTransaction.deserialize(Buffer.from(swapTransaction, 'base64'));
tx.sign([kp]);

// Simulasi dulu — jangan siarkan bila gagal.
const sim = await conn.simulateTransaction(tx, { sigVerify: true });
if (sim.value.err) throw new Error(`simulasi gagal: ${JSON.stringify(sim.value.err)}`);
console.log('simulasi OK, units', sim.value.unitsConsumed);

const sig = await conn.sendRawTransaction(tx.serialize(), { maxRetries: 3 });
console.log('tx', sig);
const bh = await conn.getLatestBlockhash('confirmed');
await conn.confirmTransaction({ signature: sig, ...bh }, 'confirmed');

const balAfter = await conn.getBalance(kp.publicKey);
const { getAssociatedTokenAddress, getAccount } = await import('@solana/spl-token');
const { PublicKey } = await import('@solana/web3.js');
const ata = await getAssociatedTokenAddress(new PublicKey(USDC_MINT), kp.publicKey);
const usdc = Number((await getAccount(conn, ata)).amount) / 1e6;
console.log('SOL after', balAfter / 1e9, 'USDC after', usdc);
console.log('SWAP_DONE', JSON.stringify({ sig, solIn: lamports / 1e9, usdcOut: usdc, solBefore: balBefore / 1e9, solAfter: balAfter / 1e9 }));
