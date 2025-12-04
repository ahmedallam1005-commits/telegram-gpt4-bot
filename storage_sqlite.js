/*
storage_sqlite.js
A lightweight SQLite-based storage for contexts and stats.
Uses sqlite3 in serialized mode for simplicity.
*/
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_FILE = process.env.SQLITE_FILE || path.join(__dirname, 'data', 'bot.db');
if(!fs.existsSync(path.dirname(DB_FILE))) fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

const db = new sqlite3.Database(DB_FILE);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS contexts (
    chat_id TEXT,
    role TEXT,
    content TEXT,
    created_at INTEGER
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS stats (
    key TEXT PRIMARY KEY,
    value INTEGER
  )`);
});

function pushContext(chatId, message){
  const stmt = db.prepare("INSERT INTO contexts (chat_id, role, content, created_at) VALUES (?, ?, ?, ?)");
  stmt.run(String(chatId), message.role, message.content, Date.now());
  stmt.finalize();
}

function getContext(chatId, limit=100, cb){
  db.all("SELECT role, content FROM contexts WHERE chat_id = ? ORDER BY rowid DESC LIMIT ?", [String(chatId), limit], (err, rows) => {
    if(err) return cb([]);
    // reverse to chronological
    cb(rows.reverse().map(r=>({ role:r.role, content:r.content })));
  });
}

function clearContext(chatId){
  db.run("DELETE FROM contexts WHERE chat_id = ?", [String(chatId)]);
}

function incrStat(key){
  db.run("INSERT INTO stats (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1", [key]);
}

function getAllStats(cb){
  db.all("SELECT key, value FROM stats", [], (err, rows) => {
    if(err) return cb({});
    const out = {};
    rows.forEach(r=> out[r.key]=r.value);
    cb(out);
  });
}

module.exports = {
  pushContext,
  getContext,
  clearContext,
  incrStat,
  getAllStats
};

