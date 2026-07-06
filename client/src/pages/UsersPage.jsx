import { useState, useEffect, useCallback } from 'react';
import { getUsers, createUser } from '../api';

const emptyForm = { name: '', email: '', role: 'staff' };

function UsersPage() {
    const [users, setUsers] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState(null);

    const loadUsers = useCallback(async () => {
        try {
            setUsers(await getUsers());
        } catch (err) {
            setError(err.message);
        }
    }, []);

    useEffect(() => { loadUsers(); }, [loadUsers]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            await createUser(form);
            setForm(emptyForm);
            loadUsers();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="page">
            <h2>Users</h2>
            {error && <p className="error">{error}</p>}

            <form className="card" onSubmit={handleSubmit}>
                <h3>Add user</h3>
                <div className="form-row">
                    <input
                        placeholder="Name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                    />
                    <input
                        type="email"
                        placeholder="Email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                    />
                    <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                        <option value="owner">Owner</option>
                        <option value="staff">Staff</option>
                        <option value="client">Client</option>
                    </select>
                    <button type="submit">Add user</button>
                </div>
            </form>

            <table className="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(u => (
                        <tr key={u.id}>
                            <td>{u.name}</td>
                            <td>{u.email}</td>
                            <td>{u.role}</td>
                        </tr>
                    ))}
                    {users.length === 0 && (
                        <tr><td colSpan="3">No users yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default UsersPage;
