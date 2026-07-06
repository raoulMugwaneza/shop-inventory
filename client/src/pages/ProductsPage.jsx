import { useState, useEffect, useCallback } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct, getCategories, createCategory } from '../api';

const emptyForm = { name: '', category_id: '', price: '', expected_quantity: '' };

function ProductsPage() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [newCategoryName, setNewCategoryName] = useState('');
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

    const visibleProducts = categoryFilter
        ? products.filter(p => String(p.category_id) === categoryFilter)
        : products;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        const payload = {
            name: form.name,
            category_id: form.category_id ? Number(form.category_id) : null,
            price: Number(form.price),
            expected_quantity: Number(form.expected_quantity) || 0,
        };

        try {
            if (editingId) {
                await updateProduct(editingId, payload);
            } else {
                await createProduct(payload);
            }
            setForm(emptyForm);
            setEditingId(null);
            loadData();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleEdit = (product) => {
        setEditingId(product.id);
        setForm({
            name: product.name,
            category_id: product.category_id || '',
            price: product.price,
            expected_quantity: product.expected_quantity,
        });
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this product?')) return;
        try {
            await deleteProduct(id);
            loadData();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        try {
            await createCategory({ name: newCategoryName.trim() });
            setNewCategoryName('');
            loadData();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="page">
            <h2>Products</h2>
            {error && <p className="error">{error}</p>}

            <form className="card" onSubmit={handleSubmit}>
                <h3>{editingId ? 'Edit product' : 'Add product'}</h3>
                <div className="form-row">
                    <input
                        placeholder="Name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                    />
                    <select
                        value={form.category_id}
                        onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    >
                        <option value="">No category</option>
                        {categories.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    <input
                        type="number"
                        step="0.01"
                        placeholder="Price"
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        required
                    />
                    <input
                        type="number"
                        placeholder="Expected quantity"
                        value={form.expected_quantity}
                        onChange={(e) => setForm({ ...form, expected_quantity: e.target.value })}
                        required
                    />
                    <button type="submit">{editingId ? 'Save' : 'Add'}</button>
                    {editingId && (
                        <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <form className="card" onSubmit={handleAddCategory}>
                <h3>Add category</h3>
                <div className="form-row">
                    <input
                        placeholder="Category name"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <button type="submit">Add category</button>
                </div>
            </form>

            <div className="filter-row">
                <label>Browse by category:</label>
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                    <option value="">All categories</option>
                    {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
            </div>

            <table className="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Expected qty</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {visibleProducts.map(p => (
                        <tr key={p.id}>
                            <td>{p.name}</td>
                            <td>{categoryName(p.category_id)}</td>
                            <td>${Number(p.price).toFixed(2)}</td>
                            <td>{p.expected_quantity}</td>
                            <td>
                                <button onClick={() => handleEdit(p)}>Edit</button>
                                <button onClick={() => handleDelete(p.id)}>Delete</button>
                            </td>
                        </tr>
                    ))}
                    {visibleProducts.length === 0 && (
                        <tr><td colSpan="5">No products yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default ProductsPage;
