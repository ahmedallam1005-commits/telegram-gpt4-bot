// storage.js - wrapper to choose JSON storage or SQLite storage based on env STORAGE_TYPE
const type = (process.env.STORAGE_TYPE || 'json').toLowerCase();
if(type === 'sqlite') {
  module.exports = require('./storage_sqlite');
} else {
  module.exports = require('./utils').Storage;
}

