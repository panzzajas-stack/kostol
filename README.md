# Bot Telegram Pantau USDT BEP20 (Vercel)

Fitur persis contoh: notif USDT Masuk/Keluar + saldo + nilai Rp + kurs Indodax,
`/add /addmany /list /balance /remove /pause /resume /help`, multi-wallet, total saldo.

## Deploy
1. Buat bot di @BotFather, simpan token.
2. Deploy folder ini ke Vercel (import dari GitHub / `vercel deploy`).
3. Di Vercel → Settings → Environment Variables isi:
   - `TELEGRAM_BOT_TOKEN` = token BotFather
   - `CRON_SECRET` = kata sandi acak bebas
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` = dari Upstash Redis gratis
     (wajib supaya daftar wallet tidak hilang; tanpa ini data cuma di memori)
   - opsional `WALLETS` = alamat awal, pisah koma; `CHAT_ID` = chat id Telegram kamu
4. Set webhook (ganti TOKEN & domain):
   `https://api.telegram.org/botTOKEN/setWebhook?url=https://DOMAIN.vercel.app/api/webhook`
5. Pengecekan transaksi: Vercel Hobby cron cuma 1x/hari, jadi pakai pemicu luar gratis
   (mis. cron-job.org) tiap 1-5 menit ke `https://DOMAIN.vercel.app/api/cron`
   dengan header `Authorization: Bearer CRON_SECRET`.
6. Chat bot: `/start`, lalu `/add 0xAlamatWallet`, cek `/balance`.
