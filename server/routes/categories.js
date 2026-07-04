const express = require('express');
const router = express.Router(); 
const db = require('../db/connection');

router.get('/', (req, res) => {
    const categories = db.prepare('SELECT * FROM categories').all();
    res.json(categories);
});

router.post('/', (req, res) => {
    const {name} = req.body;
    const stmt = db.prepare(`
        INSERT INTO categories (name)
        VALUES (?)
        `);
    const result = stmt.run(name);

    res.status(201).json({ id: result.lastInsertRowid, name}); 
}); 

router.put('/:id', (req,res) => {
    const {name} = req.body;

    const stmt = db.prepare( `
        UPDATE categories
        SET name = ?
        WHERE id = ?
        `);

        const result = stmt.run(name, req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({error: 'Category not found' }); 
        }

        res.json({ id: req.params.id, name});

      });

    router.delete('/:id', (req,res) => {
        const productsUsingCategory = db.prepare(
            'SELECT name FROM products WHERE category_id = ?'
        ).all(req.params.id); 

        if (productsUsingCategory.length > 0){
            const productNames = productsUsingCategory.map(p => p.name).join(', ');
            return res.status(409).json({
                error: `Cannot delete category: ${productsUsingCategory.length} product(s) still reference it`,
                products: productNames
            })
        }

        const stmt = db.prepare('DELETE FROM categories WHERE id =?');
        const result = stmt.run(req.params.id);

        if (result.changes === 0){
            return res.status(404).json({error: 'Category not found'});
        }

        res.status(204).send(); 
    }); 

 



module.exports = router; 