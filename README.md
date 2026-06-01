# Media Downloader Telegram Bot

Bot Telegram untuk download video/foto dari TikTok (tanpa watermark), Instagram, dan Facebook dengan kualitas terbaik + audio terpisah.

## Fitur

- **Auto-detect platform** — kirim link, bot otomatis mengenali sumbernya
- **TikTok** — video tanpa watermark + audio
- **Instagram** — foto/video/carousel + audio
- **Facebook** — video/foto + audio
- **Kualitas maksimal** — video diunduh dengan resolusi tertinggi
- **Support grup & forum** — reply langsung ke pesan pengirim, support topic/thread
- **Fallback API** — jika satu server mati, otomatis coba server lain
- **Logging** — semua aktivitas tercatat di `bot.log`

## Setup

1. Buat bot di [@BotFather](https://t.me/BotFather) dan copy token
2. Install dependencies:
   ```bash
   npm install
   ```
3. Buat file `.env` dari template:
   ```bash
   cp .env.example .env
   ```
4. Isi `BOT_TOKEN` di file `.env` dengan token dari BotFather
5. Jalankan bot:
   ```bash
   npm start
   ```

## Penggunaan

Kirim link dari platform yang didukung langsung ke chat bot (private atau grup):

```
https://www.tiktok.com/@user/video/1234567890
https://www.instagram.com/p/ABC123/
https://www.facebook.com/watch?v=1234567890
```

Bot otomatis mendeteksi platform dan mengirim media + audio (jika video).

## API

Bot menggunakan [Cobalt API](https://cobalt.tools) via community instances (gratis, tanpa API key).
