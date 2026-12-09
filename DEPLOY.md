# Deploy — x402 Pay-Per-Answer Agent

**Target utama: Render (free tier, tanpa kartu).** Alternatif: Railway
(cek kebutuhan kartu saat deploy — belum diverifikasi).

## Kenapa Render

- Free web service Node.js, tanpa kartu untuk tier gratis.
- Membaca `render.yaml` di repo (build `npm install`, start `npm start`).
- Health check di `/api/health` — Render me-restart service bila health gagal.
- Port: Render menyuntik `PORT` sendiri; server membaca `process.env.PORT`.

## Langkah deploy (setelah repo GitHub publik)

1. Buka https://dashboard.render.com → New → Web Service.
2. Hubungkan repo `opelphantom96/x402-pay-per-answer-agent` (nama repo usulan).
3. Render mendeteksi `render.yaml` — periksa nama service + branch `main`.
4. Di dashboard → Environment → tambah Secret:
   - `COINGECKO_API_KEY` = key Analyst (nilai dari `.env` lokal — JANGAN
     tempel di chat/log; isi langsung di dashboard Render).
   - `PAYMENT_MODE` = `key` (demo juri; x402 hanya bila wallet terdanai +
     persetujuan).
   - `TOKENLAB_POLISH` = `0` (polish LLM butuh helper + kredensial Vault yang
     tidak ada di Render — jawaban template deterministik di live).
5. Deploy → tunggu build → buka URL live → cek:
   - `GET /api/health` → `ok: true`, `coingecko.gecko_says` = "(V3) To the Moon!"
   - `POST /api/ask` `{"question":"Berapa harga SOL hari ini?"}` → jawaban + `via: key`
   - UI `/` → memuat, contoh pertanyaan jalan.
6. Catat URL live untuk form submit Superteam.

## Catatan free tier (jujur)

- Free service **tidur setelah ~15 menit tanpa traffic**; request pertama
  setelah tidur butuh cold start ±30–60 detik. Untuk demo juri: buka URL live
  beberapa menit sebelum demo/video agar service hangat.
- 750 jam/bulan gratis — cukup untuk 1 service 24/7.
- `payments.log` TIDAK persisten di Render free (disk ephemeral) — struk
  pembayaran tetap tampil di UI saat jawaban dibuat; riwayat `/api/receipts`
  bisa kosong setelah restart. Bukan blocker demo.

## Yang TIDAK dilakukan di deploy ini

- TIDAK ada dana mainnet, TIDAK ada broadcast x402 (mode key).
- TIDAK ada kredensial di repo (`.env` gitignored; key hanya di dashboard).
- TIDAK ada polish LLM di live (butuh Vault — hanya lokal).

## Alternatif (bila Render bermasalah)

- **Railway:** deploy dari repo, `npm start`; free trial — verifikasi apakah
  butuh kartu saat daftar sebelum memilih. Env var sama seperti di atas.
- **Cloudflare Workers:** butuh port server ke Hono/worker — usaha lebih,
  hanya bila Render + Railway gagal.
