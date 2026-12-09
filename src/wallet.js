// wallet.js — agent wallet (Keypair Solana) + util devnet.
// Keypair agen ASLI hanya dibaca dari path env AGENT_SOLANA_KEYPAIR dan
// TIDAK PERNAH dicetak / dikirim ke mana pun. Secret key tidak pernah
// keluar dari proses ini.
import { readFileSync, existsSync } from 'node:fs';
import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { CONFIG } from './config.js';

/** Muat keypair agen dari file JSON (format Solana CLI: array 64 byte). */
export function loadAgentKeypair() {
  if (!CONFIG.agentKeypairPath || !existsSync(CONFIG.agentKeypairPath)) {
    return null;
  }
  const secret = Uint8Array.from(JSON.parse(readFileSync(CONFIG.agentKeypairPath, 'utf8')));
  return Keypair.fromSecretKey(secret);
}

/** Keypair FRESH untuk test devnet — JANGAN pakai keypair agen untuk test. */
export function freshKeypair() {
  return Keypair.generate();
}

export async function getBalanceSol(connection, publicKey) {
  const lamports = await connection.getBalance(publicKey);
  return lamports / LAMPORTS_PER_SOL;
}

export async function getUsdcBalance(connection, ownerPubkey) {
  const { getAssociatedTokenAddress, getAccount } = await import('@solana/spl-token');
  const ata = await getAssociatedTokenAddress(
    new PublicKey(CONFIG.x402.usdcMintSolana),
    ownerPubkey,
  );
  try {
    const acc = await getAccount(connection, ata);
    return Number(acc.amount) / 1e6;
  } catch {
    return 0; // ATA belum ada = saldo 0
  }
}

/** Ringkasan wallet agen (read-only, aman ditampilkan di UI). */
export async function agentWalletSummary() {
  const kp = loadAgentKeypair();
  const connection = new Connection(CONFIG.rpcMainnet, 'confirmed');
  if (!kp) {
    return {
      connected: false,
      address: null,
      note: 'AGENT_SOLANA_KEYPAIR belum diset — mode key aktif, x402 nonaktif.',
    };
  }
  const [sol, usdc] = await Promise.all([
    getBalanceSol(connection, kp.publicKey),
    getUsdcBalance(connection, kp.publicKey),
  ]);
  return {
    connected: true,
    address: kp.publicKey.toBase58(),
    sol,
    usdc,
    network: 'solana-mainnet',
  };
}
