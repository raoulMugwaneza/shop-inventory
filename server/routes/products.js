const express = require('express');
const router = express.Router();
const db = require('../db/connection'); 

router.get('/', (req, res) => {
    const products = db.prepare('SELECT * FROM products').all();
    res.json(products);
}); 

router.post('/', (req, res) => {
    const {name, category_id, price, expected_quantity } = req.body;
    try {
        const stmt = db.prepare(`
            INSERT INTO products (name, category_id, price, expected_quantity)
            VALUES (?, ?, ?, ?)
            `);
        const result = stmt.run(name, category_id, price, expected_quantity);

        res.status(201).json({ id: result.lastInsertRowid, name, category_id, price, expected_quantity});
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(400).json({ error: 'category_id does not match an existing category' });
        }
        throw err;
    }
});

router.put('/:id', (req,res) => {
    const { name, category_id, price, expected_quantity } = req.body;

    try {
        const stmt = db.prepare( `
            UPDATE products
            SET name = ?, category_id = ?, price = ?, expected_quantity = ?
            WHERE id = ?
            `);

        const result = stmt.run(name, category_id, price, expected_quantity, req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({error: 'Product not found' });
        }

        res.json({ id: req.params.id, name, category_id, price, expected_quantity});
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(400).json({ error: 'category_id does not match an existing category' });
        }
        throw err;
    }
});

    router.delete('/:id', (req,res) => {
        try {
            const stmt = db.prepare('DELETE FROM products WHERE id =?');
            const result = stmt.run(req.params.id);

            if (result.changes === 0){
                return res.status(404).json({error: 'Product not found'});
            }

            res.status(204).send();
        } catch (err) {
            if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
                return res.status(409).json({ error: 'Cannot delete product: it is referenced by existing orders or stock movements' });
            }
            throw err;
        }
    });

 



module.exports = router; 