const BASE_URL = 'http://localhost:3000';

async function request(path, options = {}) {
    const res = await fetch(`${BASE_URL}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });

    if (res.status === 204) return null;

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        const message = (data && data.error) || `Request failed: ${res.status}`;
        throw new Error(message);
    }

    return data;
}

// Products
export const getProducts = () => request('/products');
export const createProduct = (product) => request('/products', { method: 'POST', body: JSON.stringify(product) });
export const updateProduct = (id, product) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(product) });
export const deleteProduct = (id) => request(`/products/${id}`, { method: 'DELETE' });

// Categories
export const getCategories = () => request('/categories');
export const createCategory = (category) => request('/categories', { method: 'POST', body: JSON.stringify(category) });

// Users
export const getUsers = () => request('/users');
export const createUser = (user) => request('/users', { method: 'POST', body: JSON.stringify(user) });

// Orders
export const getOrders = (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/orders${query ? `?${query}` : ''}`);
};
export const getOrder = (id) => request(`/orders/${id}`);
export const placeOrder = (order) => request('/orders', { method: 'POST', body: JSON.stringify(order) });
export const approveOrder = (id, approved_by) => request(`/orders/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ approved_by }) });
export const rejectOrder = (id, approved_by) => request(`/orders/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ approved_by }) });

// Stock
export const postStockCount = (count) => request('/stock/count', { method: 'POST', body: JSON.stringify(count) });
export const getDiscrepancies = (flaggedOnly = false) => request(`/stock/discrepancies${flaggedOnly ? '?flagged=true' : ''}`);
export const getMovements = (productId) => request(`/stock/movements/${productId}`);
