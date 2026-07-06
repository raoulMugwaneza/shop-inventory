const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'shop_inventory.db');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

// Self-applying migration: stock_movements needs a running-balance column
// (resulting_quantity) so approvals/manual counts/restocks can log an
// accurate expected-quantity snapshot for the discrepancy report, without
// requiring a manual migration step.
const stockMovementColumns = db.prepare("PRAGMA table_info(stock_movements)").all();
const hasResultingQuantity = stockMovementColumns.some(col => col.name === 'resulting_quantity');

if (stockMovementColumns.length > 0 && !hasResultingQuantity) {
    db.exec('ALTER TABLE stock_movements ADD COLUMN resulting_quantity INTEGER');
}

module.exports = db;
