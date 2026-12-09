# Naskah Video Demo — x402 Pay-Per-Answer Agent (maks 3 menit)

**Format:** rekaman layar + narasi Bahasa Indonesia (rekam dengan perekam layar
biasa, rakit dengan ffmpeg — JANGAN generate video AI, diblokir permanen).
**Target durasi: ±2:40.** Rekam SETELAH: deploy live jalan + (bila disetujui)
1 pembayaran x402 mainnet terbukti. Bila pembayaran mainnet belum ada, adegan 3
diganti tampilan dry-run + probe 402 (jujur: sebut "alur pembayaran diuji
tanpa dana; broadcast menunggu pendanaan").

## Adegan

### 0:00–0:15 — Hook (layar: UI live)
> "Bayangkan agen AI yang membayar datanya sendiri. Tiap kali ia menjawab
> pertanyaan pasar, ia membayar CoinGecko $0,005 USDC lewat x402 — tanpa API key."

Tampilkan URL live + judul app.

### 0:15–0:55 — Tanya jawab live (layar: UI, ketik pertanyaan)
1. Ketik: "Berapa harga SOL dan BTC hari ini?" → Enter.
2. Jawaban muncul: harga + perubahan 24 jam + verdict.
3. Sorot baris meta: `Data via: /simple/price (key) · Biaya: $0 USDC`.
4. Klik contoh "Trending" → top 5 koin trending tampil.
5. Klik contoh "Pool Solana" → pool tampil.

Narasi: "Agen memutuskan sendiri endpoint apa yang dibutuhkan — harga,
trending, token Solana, atau pool — lalu menjawab dengan verdict dari data,
bukan sekadar angka."

### 0:55–1:40 — x402: bayar per jawaban (layar: terminal + UI struk)
1. Terminal: `npm run smoke` → sorot baris `x402 402 challenge PASS` dan
   `x402 opsi Solana $0,005 PASS`.
2. Tunjukkan respons 402 (decode ringkas): amount 5000, USDC, payTo,
   timeout 60 detik.
3. Bila pembayaran mainnet sudah terbukti: tampilkan struk di UI
   (jumlah $0,005 USDC, tx Solscan). Bila belum: tampilkan hasil
   `scripts/x402-dryrun.mjs` (fail-closed: "tanpa dana, tanpa broadcast, $0
   bergerak") + sebut pengaman allowlist payTo / cap $0,01 / kuota harian $0,50.

Narasi: "Tanpa API key, CoinGecko menjawab 402: bayar dulu. Agen memeriksa
penerima dan jumlahnya, membayar $0,005 USDC, lalu mendapat data. Pengaman
menolak pembayaran apa pun di luar allowlist."

### 1:40–2:15 — Bukti onchain + keamanan (layar: terminal + kode)
1. Terminal: `npm run devnet-dryrun` → semua PASS (instruksi transfer SPL
   5000 unit ke payTo CoinGecko, terverifikasi tanpa broadcast).
2. Sorot `src/x402.js`: `beforePayment` — allowlist payTo, asset USDC,
   cap, kuota harian, ledger `payments.log`.
3. Sorot `.gitignore` + sebut: API key dan keypair tidak pernah masuk repo.

Narasi: "Jalur pembayarannya dibuktikan di devnet tanpa dana, dan setiap
pembayaran dicatat di ledger dengan batas harian."

### 2:15–2:40 — Penutup (layar: UI + atribusi)
1. Kembali ke UI; satu pertanyaan terakhir (token Solana).
2. Tampilkan atribusi "Data by Coingecko API".
3. Layar akhir (teks): repo GitHub + URL live + "CoinGecko Long Tail
   Hackathon — Track AI Agents".

Narasi: "Agen yang mengubah data menjadi keputusan — dan membayar datanya
sendiri, onchain. Terima kasih."

## Checklist sebelum rekam
- [ ] Service live hangat (buka URL 5 menit sebelumnya — Render free tidur)
- [ ] `npm run smoke` 8/8 + `npm run unit` + `npm run devnet-dryrun` lolos
- [ ] (Bila disetujui) ≥1 pembayaran x402 mainnet $0,005 + tx Solscan
- [ ] Narasi ≤2:40, audio jelas, tanpa musik berlisensi
- [ ] Export 1080p, cek ulang durasi ≤3:00 sebelum submit
