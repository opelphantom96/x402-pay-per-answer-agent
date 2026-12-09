// devnet-onchain.mjs — BUKTI aksi onchain di Solana DEVNET (tanpa dana asli).
// Keypair FRESH (bukan keypair agen). Langkah:
// 1) Airdrop 1 SOL devnet ke wallet test A.
// 2) Transfer 0,01 SOL dari A ke wallet test B (tx nyata devnet).
// 3) Buat SPL mint test (6 desimal), mint 1.000 token ke A, transfer 100 ke B
//    — jalur instruksi token yang SAMA PERSIS dengan transfer USDC x402
//    (getAssociatedTokenAddress + createTransferInstruction), hanya mint-nya beda.
// Semua signature dicetak + link explorer devnet.
import { writeFileSync } from 'node:fs';
import {
  Connection, Keypair, LAMPORTS_PER_SOL, PublicKey,
  SystemProgram, Transaction, sendAndConfirmTransaction,
} from '@solana/web3.js';
import {
  createMint, getOrCreateAssociatedTokenAccount, mintTo, transfer as splTransfer,
} from '@solana/spl-token';
import { CONFIG } from '../src/config.js';

const connection = new Connection(CONFIG.rpcDevnet, 'confirmed');
const A = Keypair.generate();
const B = Keypair.generate();
writeFileSync(new URL('../devnet-test-keypair.json', import.meta.url).pathname,
  JSON.stringify(Array.from(A.secretKey)));
console.log('Wallet test A:', A.publicKey.toBase58());
console.log('Wallet test B:', B.publicKey.toBase58());

// 1) Airdrop
const sigAirdrop = await connection.requestAirdrop(A.publicKey, LAMPORTS_PER_SOL);
await connection.confirmTransaction(sigAirdrop, 'confirmed');
console.log('AIRDROP 1 SOL devnet:', sigAirdrop, '-> https://explorer.solana.com/tx/' + sigAirdrop + '?cluster=devnet');

// 2) Transfer SOL A -> B
const tx = new Transaction().add(SystemProgram.transfer({
  fromPubkey: A.publicKey, toPubkey: B.publicKey, lamports: 0.01 * LAMPORTS_PER_SOL,
}));
const sigSol = await sendAndConfirmTransaction(connection, tx, [A]);
console.log('TRANSFER 0,01 SOL A->B:', sigSol, '-> https://explorer.solana.com/tx/' + sigSol + '?cluster=devnet');
console.log('Saldo B sekarang (SOL):', (await connection.getBalance(B.publicKey)) / LAMPORTS_PER_SOL);

// 3) SPL token test: mint + transfer (jalur sama dengan USDC x402)
const mint = await createMint(connection, A, A.publicKey, null, 6);
console.log('Mint test (6 desimal):', mint.toBase58());
const ataA = await getOrCreateAssociatedTokenAccount(connection, A, mint, A.publicKey);
const ataB = await getOrCreateAssociatedTokenAccount(connection, A, mint, B.publicKey);
await mintTo(connection, A, mint, ataA.address, A, 1000_000000);
const sigSpl = await splTransfer(connection, A, ataA.address, ataB.address, A, 100_000000);
console.log('TRANSFER 100 token test A->B:', sigSpl, '-> https://explorer.solana.com/tx/' + sigSpl + '?cluster=devnet');
console.log('Saldo token B:', Number((await connection.getTokenAccountBalance(ataB.address)).value.amount) / 1e6);

console.log('\nDEVNET: SEMUA TRANSAKSI BERHASIL (keypair test disimpan di devnet-test-keypair.json, gitignored).');
