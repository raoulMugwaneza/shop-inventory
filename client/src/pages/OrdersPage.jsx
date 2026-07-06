import { useState, useEffect, useCallback } from 'react';
import { getProducts, getUsers, getOrders, placeOrder } from '../api';

function OrdersPage({ currentUserId }) {
    const [products, setProducts] = useState([]);
    const [users, setUsers] = useState([]);
    const [orders, setOrders] = useState([]);
    const [clientId, setClientId] = useState('');
    const [items, setItems] = useState([{ product_id: '', quantity: '' }]);
    const [statusFilter, setStatusFilter] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);

    const loadOrders = useCallback(async () => {
        try {
            setOrders(await getOrders(statusFilter ? { status: statusFilter } : {}));
        } catch (err) {
            setError(err.message);
        }
    }, [statusFilter]);

    useEffect(() => {
        Promise.all([getProducts(), getUsers()])
            .then(([productsData, usersData]) => {
                setProducts(productsData);
                setUsers(usersData);
            })
            .catch(err => setError(err.message));
    }, []);

    useEffect(() => {
        if (currentUserId && !clientId) setClientId(String(currentUserId));
    }, [currentUserId, clientId]);

    useEffect(() => { loadOrders(); }, [loadOrders]);

    const updateItem = (index, field, value) => {
        const next = [...items];
        next[index] = { ...next[index], [field]: value };
        setItems(next);
    };

    const addItemRow = () => setItems([...items, { product_id: '', quantity: '' }]);
    const removeItemRow = (index) => setItems(items.filter((_, i) => i !== index));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setMessage(null);

        const validItems = items
            .filter(i => i.product_id && i.quantity)
            .map(i => ({ product_id: Number(i.product_id), quantity: Number(i.quantity) }));

        if (!clientId || validItems.length === 0) {
            setError('Select a client and at least one product with quantity.');
            return;
        }

        try {
            const order = await placeOrder({ client_id: Number(clientId), items: validItems });
            setMessage(`Order #${order.id} placed with ${order.items.length} item(s), awaiting approval.`);
            setItems([{ product_id: '', quantity: '' }]);
            loadOrders();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="page">
            <h2>Orders</h2>
            {error && <p className="error">{error}</p>}
            {message && <p className="success">{message}</p>}

            <form className="card" onSubmit={handleSubmit}>
                <h3>Place order</h3>
                <div className="form-row">
                    <label>Client:</label>
                    <select value={clientId} onChange={(e) => setClientId(e.target.value)} required>
                        <option value="">Select client...</option>
                        {users.map(u => (
                            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                        ))}
                    </select>
                </div>

                {items.map((item, index) => (
                    <div className="form-row" key={index}>
                        <select
                            value={item.product_id}
                            onChange={(e) => updateItem(index, 'product_id', e.target.value)}
                        >
                            <option value="">Select product...</option>
                            {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                        <input
                            type="number"
                            placeholder="Quantity"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                        />
                        {items.length > 1 && (
                            <button type="button" onClick={() => removeItemRow(index)}>Remove</button>
                        )}
                    </div>
                ))}
                <div className="form-row">
                    <button type="button" onClick={addItemRow}>+ Add item</button>
                    <button type="submit">Place order</button>
                </div>
            </form>

            <div className="filter-row">
                <label>Filter by status:</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="">All</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                </select>
            </div>

            <table className="table">
                <thead>
                    <tr>
                        <th>Order #</th>
                        <th>Client</th>
                        <th>Status</th>
                        <th>Approved by</th>
                        <th>Placed</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map(o => (
                        <tr key={o.id}>
                            <td>{o.id}</td>
                            <td>{o.client_name}</td>
                            <td><span className={`status-badge status-${o.status}`}>{o.status}</span></td>
                            <td>{o.approved_by_name || '—'}</td>
                            <td>{new Date(o.created_at).toLocaleString()}</td>
                        </tr>
                    ))}
                    {orders.length === 0 && (
                        <tr><td colSpan="5">No orders yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default OrdersPage;
