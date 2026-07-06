const express = require('express');
const router = express.Router();
const db = require('../db/connection');

// POST /stock/count  { product_id, actual_quantity, counted_by }
// Logs a manual physical stock count against a product's system-expected
// quantity, records the discrepancy in stock_movements, and syncs
// products.expected_quantity to the freshly counted value.
router.post('/count', (req, res) => {
    const { product_id, actual_quantity, counted_by } = req.body;

    if (!product_id || actual_quantity === undefined || actual_quantity === null || !counted_by) {
        return res.status(400).json({ error: 'product_id, actual_quantity, and counted_by are required' });
    }
    if (actual_quantity < 0) {
        return res.status(400).json({ error: 'actual_quantity cannot be negative' });
    }

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    const counter = db.prepare('SELECT * FROM users WHERE id = ?').get(counted_by);
    if (!counter) {
        return res.status(404).json({ error: 'counted_by does not match an existing user' });
    }

    const expectedBefore = product.expected_quantity;
    const discrepancy = actual_quantity - expectedBefore;

    const recordCount = db.transaction(() => {
        db.prepare('UPDATE products SET expected_quantity = ? WHERE id = ?').run(actual_quantity, product_id);

        return db.prepare(`
            INSERT INTO stock_movements
                (product_id, change_amount, reason, counted_by, resulting_quantity)
            VALUES (?, ?, 'manual_count', ?, ?)
            `).run(product_id, discrepancy, counted_by, actual_quantity);
    });

    const result = recordCount();

    res.status(201).json({
        id: result.lastInsertRowid,
        product_id,
        product_name: product.name,
        expected_before: expectedBefore,
        actual_quantity,
        discrepancy,
        flagged: discrepancy !== 0,
        counted_by,
        counted_by_name: counter.name
    });
});

// GET /stock/discrepancies?flagged=true  -- expected vs actual report
router.get('/discrepancies', (req, res) => {
    const { flagged } = req.query;

    let query = `
        SELECT stock_movements.id, stock_movements.product_id, products.name AS product_name,
               stock_movements.resulting_quantity - stock_movements.change_amount AS expected_before,
               stock_movements.resulting_quantity AS actual_quantity,
               stock_movements.change_amount AS discrepancy,
               stock_movements.counted_by, users.name AS counted_by_name,
               stock_movements.created_at
        FROM stock_movements
        JOIN products ON products.id = stock_movements.product_id
        LEFT JOIN users ON users.id = stock_movements.counted_by
        WHERE stock_movements.reason = 'manual_count'
        `;

    if (flagged === 'true') {
        query += ' AND stock_movements.change_amount != 0';
    }

    query += ' ORDER BY stock_movements.created_at DESC';

    const rows = db.prepare(query).all();
    const report = rows.map(row => ({ ...row, flagged: row.discrepancy !== 0 }));

    res.json(report);
});

// GET /stock/movements/:productId -- full ledger history for one product
router.get('/movements/:productId', (req, res) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.productId);
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    const movements = db.prepare(`
        SELECT stock_movements.*, users.name AS counted_by_name
        FROM stock_movements
        LEFT JOIN users ON users.id = stock_movements.counted_by
        WHERE stock_movements.product_id = ?
        ORDER BY stock_movements.created_at DESC
        `).all(req.params.productId);

    res.json({ product, movements });
});

module.exports = router;
