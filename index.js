require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

// Community instances tanpa auth (sudah diverifikasi)
const API_INSTANCES = [
  'https://cobaltapi.kittycat.boo',
  'https://apicobalt.mgytr.top',
  'https://cobaltapi.cjs.nz'
];
const HEADERS = {
  'Accept': 'application/json',
  'Content-Type': 'application/json'
};

// Logging
const LOG_FILE = path.join(__dirname, 'bot.log');
function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  fs.appendFileSync(LOG_FILE, line + '\n');
}

// Deteksi platform dari URL
function detectPlatform(url) {
  if (/tiktok\.com|vm\.tiktok/i.test(url)) return 'tiktok';
  if (/instagram\.com|instagr\.am/i.test(url)) return 'instagram';
  if (/facebook\.com|fb\.watch|fb\.com/i.test(url)) return 'facebook';
  return null;
}

// Download media via Cobalt API dengan fallback
async function downloadMedia(url, mode = 'auto') {
  for (const api of API_INSTANCES) {
    try {
      log(`Trying ${api} [${mode}] for: ${url}`);
      const res = await axios.post(`${api}/`, {
        url,
        downloadMode: mode,
        videoQuality: 'max',
        audioFormat: 'mp3'
      }, { headers: HEADERS, timeout: 30000 });
      log(`Success from ${api}: ${res.data.status}`);
      return res.data;
    } catch (err) {
      const errMsg = err.response?.data?.error?.code || err.message;
      log(`Failed ${api}: ${errMsg}`);
      if (api === API_INSTANCES[API_INSTANCES.length - 1]) throw err;
    }
  }
}

// Reply options untuk support grup + forum topic
function replyOpts(msg) {
  const opts = { reply_to_message_id: msg.message_id };
  if (msg.message_thread_id) opts.message_thread_id = msg.message_thread_id;
  return opts;
}

// Kirim media ke user
async function sendMedia(chatId, result, platform, opts) {
  if (result.status === 'picker') {
    for (const item of result.picker) {
      if (item.type === 'video') {
        await bot.sendVideo(chatId, item.url, { caption: `📹 ${platform}`, ...opts });
      } else {
        await bot.sendPhoto(chatId, item.url, { caption: `🖼️ ${platform}`, ...opts });
      }
    }
    if (result.audio) {
      await bot.sendAudio(chatId, result.audio, opts);
    }
  } else if (result.status === 'redirect' || result.status === 'tunnel') {
    const mediaUrl = result.url;
    try {
      const head = await axios.head(mediaUrl, { maxRedirects: 5, timeout: 10000 });
      const contentType = head.headers['content-type'] || '';
      if (contentType.includes('video')) {
        await bot.sendVideo(chatId, mediaUrl, { caption: `📹 ${platform}`, ...opts });
      } else if (contentType.includes('image')) {
        await bot.sendPhoto(chatId, mediaUrl, { caption: `🖼️ ${platform}`, ...opts });
      } else {
        await bot.sendDocument(chatId, mediaUrl, { caption: `📎 ${platform}`, ...opts });
      }
    } catch {
      await bot.sendDocument(chatId, mediaUrl, { caption: `📎 ${platform}`, ...opts });
    }
  }
}

// Handle pesan masuk
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text?.trim();
  const opts = replyOpts(msg);

  if (!text) return;

  if (text === '/start') {
    return bot.sendMessage(chatId,
      '👋 Halo! Kirim link video/foto dari:\n\n' +
      '• TikTok (tanpa watermark)\n' +
      '• Instagram\n' +
      '• Facebook\n\n' +
      'Bot akan otomatis mendeteksi platform dan mendownload media + audio (jika video).',
      opts
    );
  }

  const urlMatch = text.match(/https?:\/\/[^\s]+/i);
  if (!urlMatch) return;

  const url = urlMatch[0];
  const platform = detectPlatform(url);

  if (!platform) {
    return bot.sendMessage(chatId, '❌ Link tidak didukung. Kirim link dari TikTok, Instagram, atau Facebook.', opts);
  }

  log(`Request from ${msg.from?.username || msg.from?.id}: ${url} [${platform}]`);
  await bot.sendMessage(chatId, `⏳ Mengunduh dari ${platform}...`, opts);

  try {
    const result = await downloadMedia(url);

    if (result.status === 'error') {
      log(`API error: ${result.error?.code}`);
      return bot.sendMessage(chatId, `❌ Gagal: ${result.error?.code || 'Unknown error'}`, opts);
    }

    await sendMedia(chatId, result, platform, opts);

    // Download audio terpisah untuk video
    if (result.status !== 'picker') {
      try {
        const audioResult = await downloadMedia(url, 'audio');
        if (audioResult.status === 'redirect' || audioResult.status === 'tunnel') {
          await bot.sendAudio(chatId, audioResult.url, { caption: `🎵 Audio - ${platform}`, ...opts });
        }
      } catch {
        log(`Audio not available for: ${url}`);
      }
    }

    log(`Done: ${url}`);
    await bot.sendMessage(chatId, '✅ Selesai!', opts);
  } catch (err) {
    const errMsg = err.response?.data?.error?.code || err.message;
    log(`Error: ${errMsg} for ${url}`);
    await bot.sendMessage(chatId, `❌ Error: ${errMsg}`, opts);
  }
});

log('🤖 Bot berjalan...');
