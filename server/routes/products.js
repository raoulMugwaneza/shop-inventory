const express = require('express');
const router = express.Router();
const db = require('../db/connection'); 

router.get('/', (req, res) => {
    const products = db.prepare('SELECT * FROM products').all();
    res.json(products);
}); 

router.post('/', (req, res) => {
    const {name, category_id, price, expected_quantity } = req.body;
    const stmt = db.prepare(`
        INSERT INTO products (name, category_id, price, expected_quantity)
        VALUES (?, ?, ?, ?)
        `);
    const result = stmt.run(name, category_id, price, expected_quantity);

    res.status(201).json({ id: result.lastInsertRowid, name, category_id, price, expected_quantity}); 
}); 

module.exports = router; 