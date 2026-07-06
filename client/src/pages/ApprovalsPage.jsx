import { useState, useEffect, useCallback, Fragment } from 'react';
import { getOrders, getOrder, approveOrder, rejectOrder } from '../api';

function ApprovalsPage({ currentUserId, currentUserRole }) {
    const [pendingOrders, setPendingOrders] = useState([]);
    const [expandedOrder, setExpandedOrder] = useState(null);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);

    const loadPending = useCallback(async () => {
        try {
            setPendingOrders(await getOrders({ status: 'pending' }));
        } catch (err) {
            setError(err.message);
        }
    }, []);

    useEffect(() => { loadPending(); }, [loadPending]);

    const toggleExpand = async (orderId) => {
        if (expandedOrder?.id === orderId) {
            setExpandedOrder(null);
            return;
        }
        try {
            setExpandedOrder(await getOrder(orderId));
        } catch (err) {
            setError(err.message);
        }
    };

    const canApprove = currentUserRole === 'owner' || currentUserRole === 'staff';

    const handleApprove = async (orderId) => {
        setError(null);
        setMessage(null);
        try {
            await approveOrder(orderId, currentUserId);
            setMessage(`Order #${orderId} approved. Stock quantities updated.`);
            setExpandedOrder(null);
            loadPending();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleReject = async (orderId) => {
        setError(null);
        setMessage(null);
        try {
            await rejectOrder(orderId, currentUserId);
            setMessage(`Order #${orderId} rejected.`);
            setExpandedOrder(null);
            loadPending();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="page">
            <h2>Pending Order Approvals</h2>
            {error && <p className="error">{error}</p>}
            {message && <p className="success">{message}</p>}

            {!canApprove && (
                <p className="hint">
                    Select an owner or staff user in "Acting as" to approve or reject orders.
                </p>
            )}

            <table className="table">
                <thead>
                    <tr>
                        <th>Order #</th>
                        <th>Client</th>
                        <th>Placed</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {pendingOrders.map(o => (
                        <Fragment key={o.id}>
                            <tr>
                                <td>{o.id}</td>
                                <td>{o.client_name}</td>
                                <td>{new Date(o.created_at).toLocaleString()}</td>
                                <td>
                                    <button onClick={() => toggleExpand(o.id)}>
                                        {expandedOrder?.id === o.id ? 'Hide' : 'View items'}
                                    </button>
                                    <button disabled={!canApprove} onClick={() => handleApprove(o.id)}>
                                        Approve
                                    </button>
                                    <button disabled={!canApprove} onClick={() => handleReject(o.id)}>
                                        Reject
                                    </button>
                                </td>
                            </tr>
                            {expandedOrder?.id === o.id && (
                                <tr>
                                    <td colSpan="4">
                                        <table className="table nested-table">
                                            <thead>
                                                <tr>
                                                    <th>Product</th>
                                                    <th>Quantity</th>
                                                    <th>Price</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {expandedOrder.items.map(item => (
                                                    <tr key={item.id}>
                                                        <td>{item.product_name}</td>
                                                        <td>{item.quantity}</td>
                                                        <td>${Number(item.price).toFixed(2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </td>
                                </tr>
                            )}
                        </Fragment>
                    ))}
                    {pendingOrders.length === 0 && (
                        <tr><td colSpan="4">No pending orders.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default ApprovalsPage;
