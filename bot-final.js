/* bot-final.js — النسخة المحسّنة مع دعم Webhook (Render) واختيار نظام التخزين */
const { Telegraf, Markup } = require('telegraf');
const OpenAI = require('openai');
const cfg = require('./config');
const Utils = require('./utils');
const StorageWrapper = require('./storage'); // may be JSON Storage class or sqlite wrapper
const express = require('express');

const bot = new Telegraf(cfg.TELEGRAM_TOKEN);
const openai = new OpenAI({ apiKey: cfg.OPENAI_API_KEY });

// adapter to unify Storage API used previously (Storage class methods vs sqlite functions)
let storage;
let stats;

if(process.env.STORAGE_TYPE && process.env.STORAGE_TYPE.toLowerCase()==='sqlite'){
  // storage wrapper provides functions: pushContext, getContext(chatId, limit, cb), clearContext, incrStat, getAllStats(cb)
  storage = {
    pushContext: (chatId, msg) => require('./storage_sqlite').pushContext(chatId, msg),
    getContext: (chatId) => new Promise(resolve => require('./storage_sqlite').getContext(chatId, cfg.CONTEXT_TTL_MESSAGES, resolve)),
    clearContext: (chatId) => require('./storage_sqlite').clearContext(chatId),
  };
  stats = {
    incr: (k) => require('./storage_sqlite').incrStat(k),
    getAll: () => new Promise(resolve => require('./storage_sqlite').getAllStats(resolve))
  };
} else {
  const Storage = require('./utils').Storage;
  const Stats = require('./utils').Stats;
  storage = new Storage(cfg.STORAGE_FILE);
  stats = new Stats(cfg.STATS_FILE);
}

// helper to build trimmed context suitable for API limits (async aware)
async function buildMessages(chatId, latestUser){
  const raw = await (typeof storage.getContext === 'function' ? storage.getContext(chatId) : []);
  const arr = [...(raw||[]), { role: 'user', content: latestUser }];
  const trimmed = arr.slice(-cfg.CONTEXT_TTL_MESSAGES);
  return [{ role: 'system', content: 'أنت مساعد ذكي يتكلم العربية والإنجليزية بشكل طليق، وأجب باختصار عند الطلب.'}, ...trimmed];
}

bot.start(ctx => { stats.incr && stats.incr('starts'); ctx.reply(Utils.t(cfg.DEFAULT_LANG,'START')); });
bot.command('help', ctx => ctx.reply(Utils.t(cfg.DEFAULT_LANG,'HELP')));
bot.command('info', ctx => ctx.reply('Bot v1.0 — GPT-4 powered — يدعم العربية بالكامل.'));

bot.command('clear', ctx => { if(typeof storage.clearContext==='function') storage.clearContext(ctx.chat.id); ctx.reply(Utils.t(cfg.DEFAULT_LANG,'CLEARED')); stats.incr && stats.incr('clears'); });

bot.command('stats', async ctx => {
  let s = {};
  if(stats.getAll instanceof Function){
    s = stats.getAll();
  } else {
    s = await stats.getAll();
  }
  const usage = Object.entries(s||{}).map(([k,v])=>`• ${k}: ${v}`).join('\n') || 'لا توجد بيانات';
  ctx.reply(`📊 ${Utils.t(cfg.DEFAULT_LANG,'STATS_TITLE')}\n${usage}`);
});

async function suggestReplies(ctx, suggestions){
  try{
    if(!suggestions || suggestions.length===0) return;
    const buttons = suggestions.map(s=>Markup.button.callback(s,s.slice(0,40)));
    await ctx.reply('اقتراحات سريعة:', Markup.inlineKeyboard(buttons, { columns: 1 }));
  }catch(e){console.error(e)}
}

bot.on('text', async ctx => {
  const userText = ctx.message.text;
  stats.incr && stats.incr('messages');
  try{
    const messages = await buildMessages(ctx.chat.id, userText);
    const resp = await openai.chat.completions.create({ model: cfg.MODEL, messages, max_tokens: 700 });
    const assistant = resp.choices[0].message.content;

    // save contexts (support both storage types)
    if(storage.pushContext) storage.pushContext(ctx.chat.id, { role: 'user', content: userText });
    if(storage.pushContext) storage.pushContext(ctx.chat.id, { role: 'assistant', content: assistant });

    let suggestions = [];
    try{
      const maybeJson = assistant.match(/```json([\s\S]*?)```/);
      if(maybeJson){
        const parsed = JSON.parse(maybeJson[1]);
        suggestions = parsed.suggestions || [];
      }
    }catch(e){}

    await ctx.reply(assistant, { parse_mode: 'Markdown' });
    await suggestReplies(ctx, suggestions);
  }catch(e){ console.error(e); await ctx.reply(Utils.t(cfg.DEFAULT_LANG,'ERROR')); }
});

// DEPLOY: support webhook mode (Render). If WEBHOOK_URL env var exists, we'll set webhook; otherwise polling
const PORT = process.env.PORT || process.env.RENDER_PORT || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL || process.env.RENDER_EXTERNAL_URL || null;

if(WEBHOOK_URL){
  // use webhook mode
  const domain = WEBHOOK_URL.replace(/https?:\/\//, '').replace(/\/$/, '');
  const hookPath = `/telegraf/${cfg.TELEGRAM_TOKEN}`; // unique path
  const server = express();
  server.use(express.json());
  server.post(hookPath, (req, res) => bot.handleUpdate(req.body, res).then(()=>res.sendStatus(200)).catch(()=>res.sendStatus(200)));
  server.get('/', (req, res) => res.send('Bot is running.'));
  server.listen(PORT, async () => {
    await bot.telegram.setWebhook(WEBHOOK_URL + hookPath);
    console.log('Webhook set at', WEBHOOK_URL + hookPath);
    console.log('Server listening on', PORT);
  });
} else {
  // long polling
  bot.launch().then(()=>console.log('Final bot launched (polling)'));
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

