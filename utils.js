// utils.js
const fs = require('fs');
const path = require('path');

function ensureDirExists(filePath){
  const dir = path.dirname(filePath);
  if(!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readJson(file){
  try{
    if(!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file,'utf8')||"{}");
  }catch(e){
    console.error('readJson error', e);
    return {};
  }
}

function writeJson(file, obj){
  try{
    ensureDirExists(file);
    fs.writeFileSync(file, JSON.stringify(obj,null,2),'utf8');
  }catch(e){console.error('writeJson',e)}
}

class Storage{
  constructor(file){ this.file = file; this.state = readJson(file); }
  get(key, def=null){ return this.state[key] ?? def; }
  set(key, val){ this.state[key] = val; writeJson(this.file,this.state); }
  pushContext(chatId, message){
    this.state.context = this.state.context || {};
    this.state.context[chatId] = this.state.context[chatId] || [];
    this.state.context[chatId].push(message);
    writeJson(this.file,this.state);
  }
  getContext(chatId){ return (this.state.context||{})[chatId] || []; }
  clearContext(chatId){ if(this.state.context) { this.state.context[chatId]=[]; writeJson(this.file,this.state);} }
}

class Stats {
  constructor(file){ this.file = file; this.data = readJson(file); }
  incr(key){ this.data[key] = (this.data[key]||0)+1; writeJson(this.file,this.data); }
  getAll(){ return this.data; }
}

const messages = {
  ar: {
    START: "أهلاً! أنا بوت مدعوم بالذكاء الاصطناعي. ارسل رسالة للبدء.",
    HELP: "الأوامر: /start - ابدأ، /help - مساعدة، /clear - مسح السياق، /stats - إحصائيات، /info - معلومات البوت",
    CLEARED: "تم مسح السجل.",
    STATS_TITLE: "إحصائيات البوت",
    ERROR: "حدث خطأ، حاول مرة أخرى لاحقًا."
  },
  en: {
    START: "Hello! I'm an AI-powered bot. Send a message to start.",
    HELP: "Commands: /start /help /clear /stats /info",
    CLEARED: "Cleared context.",
    STATS_TITLE: "Bot Statistics",
    ERROR: "An error occurred. Try again later."
  }
};

function t(lang, key){ return (messages[lang] && messages[lang][key]) || messages['en'][key] || key; }

module.exports = { Storage, Stats, t, readJson, writeJson };

