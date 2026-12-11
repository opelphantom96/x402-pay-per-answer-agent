// proof.js — bukti mainnet terverifikasi (11 Des 2026). Semua tx finalized
// di Solana mainnet; verifikasi ulang kapan pun via Solscan / RPC
// getSignatureStatuses. Ini data publik onchain, bukan secret.
export const PROOF = {
  network: 'solana-mainnet',
  agentWallet: '6EEPet4KQ6PHHsLn5kVJrsjfnmp9p8xKwD1QHNY13Mnw',
  coingeckoPayTo: '8XhngTRitTcUJMiaDJ6azw8GRSiFPpwhnmV3HYQLHUpL',
  pricePerRequestUsdc: 0.005,
  fundingTx: '4WYdhQJW1micbddvS8UUcobvsXCFvfhMYzBHerkxRWdADpcJaXT51nqwtFWrgwCXhsppnKTK8AvgesVi8TtkcfWG',
  fundingSol: 0.0505873,
  swap: {
    tx: '4w3pqP7pSKu8Dc2yNjddAXvdTuAD4yd9D5B5VwXVCFHxtthnTRZLsXKCGwVYY8o4nocd5qnvRdBf8Q4Myx7nHN6b',
    via: 'Jupiter (route: Byreal, 0% price impact, no platform fee)',
    solIn: 0.0176,
    usdcOut: 1.005416,
  },
  payments: [
    { question: 'Berapa harga SOL sekarang?', endpoint: '/x402/simple/price', amountUsdc: 0.005, tx: '3S4oUskXnvEtoAzcyuYMSHZ8ZxzaYmJE8CmwniyushB1ipjFMMDe1cfAsx27hrYF5dqhS1DfyRK75nnpdFUVpyy1', ts: '2026-12-11T09:48:22Z' },
    { question: 'Bandingkan SOL vs ETH', endpoint: '/x402/simple/price', amountUsdc: 0.005, tx: '3w3HPUk6fVuumYHpTnAqfa2kac5UZocgFfFpmBfyMRP9UVGHtQz3Vc3g68yT96pqGXs3tcZyNrRXFXrB5ei83QUG', ts: '2026-12-11T09:49:01Z' },
    { question: 'Koin apa yang trending?', endpoint: '/x402/onchain/networks/solana/trending_pools', amountUsdc: 0.005, tx: '47BRiTLXGvD2Mnfc1swq1RHZYSqR8mDu8xTLXPGcKYuurknfvxKutZHmcqSCYub75s9pEoGnUtD58a9gmYpkyqjp', ts: '2026-12-11T09:49:04Z' },
    { question: 'Cari pool BONK di Solana', endpoint: '/x402/onchain/search/pools', amountUsdc: 0.005, tx: '25UaZLCF5QEjCvsnoattCHWwHPhTC55oPaSc9JMqAvp7M2EBPNxMS3bMGqrjsFUiiZETjtgAvgQtYBDxiahhpTHd', ts: '2026-12-11T09:49:07Z' },
  ],
  balancesAfter: { sol: 0.032227825, usdc: 0.985416 },
};
