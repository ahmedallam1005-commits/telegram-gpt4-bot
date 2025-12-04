// bot-advanced.js — ميزات إضافية: حفظ تلقائي، أوامر سريعة، إحصائيات محسّنة
const { Telegraf, Markup } = require('telegraf');
const OpenAI = require('openai');
const cfg = require('./config');
const { Storage, Stats, t } = require('./utils');

const bot = new Telegraf(cfg.TELEGRAM_TOKEN);
const openai = new OpenAI({ apiKey: cfg.OPENAI_API_KEY });
const storage = new Storage(cfg.STORAGE_FILE);
const stats = new Stats(cfg.STATS_FILE);

bot.start(ctx => ctx.reply(t(cfg.DEFAULT_LANG,'START')));

bot.command('help', ctx => ctx.reply(t(cfg.DEFAULT_LANG,'HELP')));

bot.command('stats', ctx => {
  const s = stats.getAll();
  let text = `${t(cfg.DEFAULT_LANG,'STATS_TITLE')}:\n` + Object.entries(s).map(([k,v])=>`- ${k}: ${v}`).join('\n');
  ctx.reply(text);
});

// Quick reply buttons example
bot.command('quick', ctx => {
  ctx.reply('اختر مثال:', Markup.inlineKeyboard([
    Markup.button.callback('سؤال عن المنتج','q:product'),
    Markup.button.callback('معلومة عامة','q:general')
  ]));
});

bot.action(/q:.+/, async ctx => {
  const payload = ctx.match[0].split(':')[1];
  const prompt = payload==='product' ? 'اعطني نص تسويقي قصير عن منتج' : 'اعطني معلومة عامة قصيرة';
  const r = await openai.chat.completions.create({ model: cfg.MODEL, messages: [{role:'user',content:prompt}] });
  await ctx.reply(r.choices[0].message.content);
});

bot.on('text', async ctx => {
  try{
    stats.incr('messages');
    const userText = ctx.message.text;
    storage.pushContext(ctx.chat.id, { role: 'user', content: userText });

    const ctxMessages = storage.getContext(ctx.chat.id).slice(-cfg.CONTEXT_TTL_MESSAGES);
    const messages = [{role:'system',content:'You are a helpful Arabic-first assistant.'}, ...ctxMessages];

    const resp = await openai.chat.completions.create({ model: cfg.MODEL, messages, max_tokens:600 });
    const assistant = resp.choices[0].message.content;
    storage.pushContext(ctx.chat.id, { role: 'assistant', content: assistant });
    ctx.reply(assistant, { parse_mode: 'Markdown' });
  }catch(e){ console.error(e); ctx.reply(t(cfg.DEFAULT_LANG,'ERROR')); }
});

bot.launch();

