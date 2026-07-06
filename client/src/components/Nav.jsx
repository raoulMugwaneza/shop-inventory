const PAGES = [
    { key: 'products', label: 'Products' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'stock', label: 'Stock & Discrepancies' },
    { key: 'orders', label: 'Orders' },
    { key: 'approvals', label: 'Approvals' },
    { key: 'users', label: 'Users' },
];

function Nav({ activePage, onNavigate, users, currentUserId, onChangeUser }) {
    return (
        <nav className="nav">
            <div className="nav-brand">Shop Inventory</div>

            <div className="nav-tabs">
                {PAGES.map(page => (
                    <button
                        key={page.key}
                        className={`nav-tab ${activePage === page.key ? 'active' : ''}`}
                        onClick={() => onNavigate(page.key)}
                    >
                        {page.label}
                    </button>
                ))}
            </div>

            <div className="nav-user">
                <label htmlFor="current-user">Acting as:</label>
                <select
                    id="current-user"
                    value={currentUserId || ''}
                    onChange={(e) => onChangeUser(e.target.value ? Number(e.target.value) : null)}
                >
                    <option value="">Select user...</option>
                    {users.map(user => (
                        <option key={user.id} value={user.id}>
                            {user.name} ({user.role})
                        </option>
                    ))}
                </select>
            </div>
        </nav>
    );
}

export default Nav;
