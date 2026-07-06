const express = require('express');
const router = express.Router();
const db = require('../db/connection');

const VALID_ROLES = ['owner', 'staff', 'client'];

router.get('/', (req, res) => {
    const users = db.prepare('SELECT id, name, email, role, created_at FROM users').all();
    res.json(users);
});

router.get('/:id', (req, res) => {
    const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(req.params.id);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
});

router.post('/', (req, res) => {
    const { name, email, role } = req.body;

    if (!name || !email || !role) {
        return res.status(400).json({ error: 'name, email, and role are required' });
    }

    if (!VALID_ROLES.includes(role)) {
        return res.status(400).json({ error: `role must be one of: ${VALID_ROLES.join(', ')}` });
    }

    try {
        const stmt = db.prepare(`
            INSERT INTO users (name, email, role)
            VALUES (?, ?, ?)
            `);
        const result = stmt.run(name, email, role);

        res.status(201).json({ id: result.lastInsertRowid, name, email, role });
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'A user with that email already exists' });
        }
        throw err;
    }
});

router.put('/:id', (req, res) => {
    const { name, email, role } = req.body;

    if (!name || !email || !role) {
        return res.status(400).json({ error: 'name, email, and role are required' });
    }

    if (!VALID_ROLES.includes(role)) {
        return res.status(400).json({ error: `role must be one of: ${VALID_ROLES.join(', ')}` });
    }

    const stmt = db.prepare(`
        UPDATE users
        SET name = ?, email = ?, role = ?
        WHERE id = ?
        `);

    const result = stmt.run(name, email, role, req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({ error: 'User not found' });
    }

    res.json({ id: req.params.id, name, email, role });
});

router.delete('/:id', (req, res) => {
    const dependentOrders = db.prepare(
        'SELECT id FROM orders WHERE client_id = ? OR approved_by = ?'
    ).all(req.params.id, req.params.id);

    if (dependentOrders.length > 0) {
        return res.status(409).json({
            error: `Cannot delete user: ${dependentOrders.length} order(s) still reference this user`
        });
    }

    try {
        const stmt = db.prepare('DELETE FROM users WHERE id = ?');
        const result = stmt.run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.status(204).send();
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json({ error: 'Cannot delete user: they are referenced by existing stock movement records' });
        }
        throw err;
    }
});

module.exports = router;
