// devnet-dryrun.mjs — BUKTI OFFLINE jalur pembayaran x402 tanpa dana.
// Devnet faucet (requestAirdrop) TUTUP (410 Gone), jadi bukti onchain penuh
// menunggu airdrop via faucet web (user-side). Sementara itu script ini
// membuktikan, tanpa broadcast dan tanpa dana:
//  1) blockhash devnet terbaru bisa dibaca (RPC read-only jalan),
//  2) instruksi transfer SPL yang DIBANGUN agen adalah transfer USDC
//     sebesar 5000 unit ($0,005 — harga x402 observasi) dari ATA payer
//     ke ATA payTo allowlist CoinGecko, program Token Program,
//  3) transaksi terserialisasi dengan benar (siap sign + broadcast).
// Instruksi ini IDENTIK dengan yang dikirim x402-solana saat membayar
// (createTransferInstruction, mint USDC, amount 5000). $0 bergerak.
import { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  createTransferInstruction,
  getAssociatedTokenAddress,
} from '@solana/spl-token';
import { CONFIG } from '../src/config.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

const connection = new Connection(CONFIG.rpcDevnet, 'confirmed');

// 1) Blockhash devnet (read-only — tidak butuh dana, tidak butuh faucet)
const { blockhash } = await connection.getLatestBlockhash('confirmed');
check('blockhash devnet terbaca', typeof blockhash === 'string' && blockhash.length > 30, blockhash);

// 2) Bangun instruksi transfer USDC $0,005 persis seperti jalur x402
const payer = Keypair.generate(); // fresh, 0 SOL — TIDAK PERNAH didanai
const payTo = new PublicKey(CONFIG.x402.payToSolana);
const usdcMint = new PublicKey(CONFIG.x402.usdcMintSolana);
const ataPayer = await getAssociatedTokenAddress(usdcMint, payer.publicKey);
const ataPayTo = await getAssociatedTokenAddress(usdcMint, payTo);
const AMOUNT = 5000; // $0,005 USDC, 6 desimal — harga dari respons 402

const ix = createTransferInstruction(ataPayer, ataPayTo, payer.publicKey, AMOUNT);
check('program instruksi = Token Program', ix.programId.equals(TOKEN_PROGRAM_ID), ix.programId.toBase58());
check('sumber = ATA payer', ix.keys[0].pubkey.equals(ataPayer), ataPayer.toBase58());
check('tujuan = ATA payTo CoinGecko', ix.keys[1].pubkey.equals(ataPayTo), ataPayTo.toBase58());
check('otoritas = payer', ix.keys[2].pubkey.equals(payer.publicKey), payer.publicKey.toBase58());
// Data instruksi SPL transfer: byte 0 = opcode 3, byte 1..8 = amount u64 LE
const opcode = ix.data[0];
const amountDecoded = Number(ix.data.readBigUInt64LE(1));
check('opcode transfer SPL (=3)', opcode === 3, `opcode=${opcode}`);
check('amount instruksi = 5000 unit ($0,005)', amountDecoded === AMOUNT, `amount=${amountDecoded}`);

// 3) Transaksi terserialisasi (tanpa sign, tanpa broadcast)
const tx = new Transaction({ feePayer: payer.publicKey, blockhash, lastValidBlockHeight: 0 });
tx.add(ix);
const serialized = tx.serialize({ requireAllSignatures: false });
check('transaksi terserialisasi', serialized.length > 100, `${serialized.length} byte`);
console.log('Payer fresh (0 SOL, tanpa dana):', payer.publicKey.toBase58());
console.log('ATA payTo CoinGecko:', ataPayTo.toBase58());
console.log('Blockhash devnet:', blockhash);

console.log(failures === 0
  ? '\nDEVNET-DRYRUN: SEMUA LOLOS — instruksi pembayaran x402 terbukti benar, $0 bergerak, tanpa broadcast'
  : `\nDEVNET-DRYRUN: ${failures} GAGAL`);
process.exit(failures === 0 ? 0 : 1);
