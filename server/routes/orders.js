const express = require('express');
const router = express.Router();
const db = require('../db/connection');

function getOrderWithItems(orderId) {
    const order = db.prepare(`
        SELECT orders.*, clients.name AS client_name, approvers.name AS approved_by_name
        FROM orders
        LEFT JOIN users clients ON clients.id = orders.client_id
        LEFT JOIN users approvers ON approvers.id = orders.approved_by
        WHERE orders.id = ?
        `).get(orderId);

    if (!order) return null;

    order.items = db.prepare(`
        SELECT order_items.id, order_items.product_id, products.name AS product_name,
               order_items.quantity, products.price
        FROM order_items
        JOIN products ON products.id = order_items.product_id
        WHERE order_items.order_id = ?
        `).all(orderId);

    return order;
}

// GET /orders?status=pending&client_id=1  -- order history / filtering
router.get('/', (req, res) => {
    const { status, client_id } = req.query;

    let query = `
        SELECT orders.*, clients.name AS client_name, approvers.name AS approved_by_name
        FROM orders
        LEFT JOIN users clients ON clients.id = orders.client_id
        LEFT JOIN users approvers ON approvers.id = orders.approved_by
        WHERE 1 = 1
        `;
    const params = [];

    if (status) {
        query += ' AND orders.status = ?';
        params.push(status);
    }
    if (client_id) {
        query += ' AND orders.client_id = ?';
        params.push(client_id);
    }
    query += ' ORDER BY orders.created_at DESC';

    const orders = db.prepare(query).all(...params);
    res.json(orders);
});

router.get('/:id', (req, res) => {
    const order = getOrderWithItems(req.params.id);

    if (!order) {
        return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
});

// POST /orders  { client_id, items: [{ product_id, quantity }] }
router.post('/', (req, res) => {
    const { client_id, items } = req.body;

    if (!client_id || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'client_id and a non-empty items array are required' });
    }

    for (const item of items) {
        if (!item.product_id || !item.quantity || item.quantity <= 0) {
            return res.status(400).json({ error: 'each item needs a product_id and a positive quantity' });
        }
    }

    const client = db.prepare('SELECT id FROM users WHERE id = ?').get(client_id);
    if (!client) {
        return res.status(404).json({ error: 'client_id does not match an existing user' });
    }

    const productIds = items.map(item => item.product_id);
    const placeholders = productIds.map(() => '?').join(', ');
    const foundProducts = db.prepare(`SELECT id FROM products WHERE id IN (${placeholders})`).all(...productIds);
    if (foundProducts.length !== new Set(productIds).size) {
        return res.status(404).json({ error: 'one or more product_id values do not exist' });
    }

    const placeOrder = db.transaction(() => {
        const orderResult = db.prepare(`
            INSERT INTO orders (client_id, status)
            VALUES (?, 'pending')
            `).run(client_id);

        const orderId = orderResult.lastInsertRowid;

        const insertItem = db.prepare(`
            INSERT INTO order_items (order_id, product_id, quantity)
            VALUES (?, ?, ?)
            `);

        for (const item of items) {
            insertItem.run(orderId, item.product_id, item.quantity);
        }

        return orderId;
    });

    const orderId = placeOrder();
    res.status(201).json(getOrderWithItems(orderId));
});

// PATCH /orders/:id/approve  { approved_by }
router.patch('/:id/approve', (req, res) => {
    const { approved_by } = req.body;

    if (!approved_by) {
        return res.status(400).json({ error: 'approved_by (user id) is required' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
        return res.status(404).json({ error: 'Order not found' });
    }
    if (order.status !== 'pending') {
        return res.status(409).json({ error: `Order is already ${order.status}` });
    }

    const approver = db.prepare('SELECT * FROM users WHERE id = ?').get(approved_by);
    if (!approver) {
        return res.status(404).json({ error: 'approved_by does not match an existing user' });
    }
    if (!['owner', 'staff'].includes(approver.role)) {
        return res.status(403).json({ error: 'Only owner or staff users can approve orders' });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

    const approveOrder = db.transaction(() => {
        const getProduct = db.prepare('SELECT * FROM products WHERE id = ?');
        const updateProduct = db.prepare('UPDATE products SET expected_quantity = ? WHERE id = ?');
        const insertMovement = db.prepare(`
            INSERT INTO stock_movements
                (product_id, change_amount, reason, reference_order_id, counted_by, resulting_quantity)
            VALUES (?, ?, 'order_approved', ?, ?, ?)
            `);

        for (const item of items) {
            const product = getProduct.get(item.product_id);
            const newQuantity = product.expected_quantity - item.quantity;

            updateProduct.run(newQuantity, product.id);
            insertMovement.run(product.id, -item.quantity, order.id, approved_by, newQuantity);
        }

        db.prepare(`
            UPDATE orders SET status = 'approved', approved_by = ? WHERE id = ?
            `).run(approved_by, order.id);
    });

    approveOrder();
    res.json(getOrderWithItems(order.id));
});

// PATCH /orders/:id/reject  { approved_by }
router.patch('/:id/reject', (req, res) => {
    const { approved_by } = req.body;

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
        return res.status(404).json({ error: 'Order not found' });
    }
    if (order.status !== 'pending') {
        return res.status(409).json({ error: `Order is already ${order.status}` });
    }

    db.prepare(`
        UPDATE orders SET status = 'rejected', approved_by = ? WHERE id = ?
        `).run(approved_by || null, order.id);

    res.json(getOrderWithItems(order.id));
});

module.exports = router;
