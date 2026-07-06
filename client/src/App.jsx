import { useState, useEffect, useCallback } from 'react';
import './App.css';
import { getUsers } from './api';
import Nav from './components/Nav';
import ProductsPage from './pages/ProductsPage';
import InventoryPage from './pages/InventoryPage';
import StockPage from './pages/StockPage';
import OrdersPage from './pages/OrdersPage';
import ApprovalsPage from './pages/ApprovalsPage';
import UsersPage from './pages/UsersPage';

function App() {
    const [page, setPage] = useState('products');
    const [users, setUsers] = useState([]);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [apiError, setApiError] = useState(false);

    const loadUsers = useCallback(async () => {
        try {
            const data = await getUsers();
            setUsers(data);
            setApiError(false);
        } catch {
            setApiError(true);
        }
    }, []);

    useEffect(() => { loadUsers(); }, [loadUsers, page]);

    const currentUser = users.find(u => u.id === currentUserId);

    return (
        <div className="app">
            <Nav
                activePage={page}
                onNavigate={setPage}
                users={users}
                currentUserId={currentUserId}
                onChangeUser={setCurrentUserId}
            />

            <main className="main">
                {apiError && (
                    <p className="error">
                        Could not reach the API at http://localhost:3000. Make sure the server is running
                        (cd server && node index.js).
                    </p>
                )}

                {page === 'products' && <ProductsPage />}
                {page === 'inventory' && <InventoryPage />}
                {page === 'stock' && <StockPage currentUserId={currentUserId} />}
                {page === 'orders' && <OrdersPage currentUserId={currentUserId} />}
                {page === 'approvals' && (
                    <ApprovalsPage currentUserId={currentUserId} currentUserRole={currentUser?.role} />
                )}
                {page === 'users' && <UsersPage />}
            </main>
        </div>
    );
}

export default App;
