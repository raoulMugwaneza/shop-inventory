import { useState, useEffect, useCallback } from 'react';
import { getProducts, getCategories } from '../api';

function InventoryPage() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState(null);

    const loadData = useCallback(async () => {
        try {
            const [productsData, categoriesData] = await Promise.all([getProducts(), getCategories()]);
            setProducts(productsData);
            setCategories(categoriesData);
        } catch (err) {
            setError(err.message);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const categoryName = (id) => categories.find(c => c.id === id)?.name || 'Uncategorized';

    const totalUnits = products.reduce((sum, p) => sum + p.expected_quantity, 0);
    const totalValue = products.reduce((sum, p) => sum + p.expected_quantity * Number(p.price), 0);

    return (
        <div className="page">
            <h2>Current Inventory</h2>
            {error && <p className="error">{error}</p>}

            <div className="stats-row">
                <div className="stat-card">
                    <div className="stat-label">Products</div>
                    <div className="stat-value">{products.length}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Total units expected</div>
                    <div className="stat-value">{totalUnits}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Total expected value</div>
                    <div className="stat-value">${totalValue.toFixed(2)}</div>
                </div>
            </div>

            <table className="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Expected quantity</th>
                        <th>Expected value</th>
                    </tr>
                </thead>
                <tbody>
                    {products.map(p => (
                        <tr key={p.id}>
                            <td>{p.name}</td>
                            <td>{categoryName(p.category_id)}</td>
                            <td>${Number(p.price).toFixed(2)}</td>
                            <td>{p.expected_quantity}</td>
                            <td>${(p.expected_quantity * Number(p.price)).toFixed(2)}</td>
                        </tr>
                    ))}
                    {products.length === 0 && (
                        <tr><td colSpan="5">No products yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default InventoryPage;
