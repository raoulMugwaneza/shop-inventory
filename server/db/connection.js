const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'shop_inventory.db');
const db = new Database(dbPath);

module.exports = db; 