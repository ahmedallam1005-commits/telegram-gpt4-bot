// bot.js  — نسخة بسيطة
const { Telegraf } = require('telegraf');
const OpenAI = require('openai');
const cfg = require('./config');
const { Storage, Stats, t } = require('./utils');

const bot = new Telegraf(cfg.TELEGRAM_TOKEN);
const openai = new OpenAI({ apiKey: cfg.OPENAI_API_KEY });
const storage = new Storage(cfg.STORAGE_FILE);
const stats = new Stats(cfg.STATS_FILE);

bot.start(ctx => {
  stats.incr('starts');
  ctx.reply(t(cfg.DEFAULT_LANG,'START'));
});

bot.command('help', ctx => ctx.reply(t(cfg.DEFAULT_LANG,'HELP')));

bot.command('clear', ctx => {
  storage.clearContext(ctx.chat.id);
  ctx.reply(t(cfg.DEFAULT_LANG,'CLEARED'));
});

bot.on('text', async ctx => {
  try{
    stats.incr('messages');
    const userText = ctx.message.text;
    const context = storage.getContext(ctx.chat.id) || [];
    context.push({ role: 'user', content: userText });
    const messages = [{ role: 'system', content: 'You are a helpful assistant that speaks Arabic and English.' }, ...context].slice(-8);

    const resp = await openai.chat.completions.create({
      model: cfg.MODEL,
      messages,
      max_tokens: 500
    });

    const assistant = resp.choices[0].message.content;
    storage.pushContext(ctx.chat.id, { role: 'assistant', content: assistant });
    ctx.reply(assistant, { parse_mode: 'Markdown' });
  }catch(e){ console.error(e); ctx.reply(t(cfg.DEFAULT_LANG,'ERROR')); }
});

bot.launch().then(()=>console.log('Basic bot started'));

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

