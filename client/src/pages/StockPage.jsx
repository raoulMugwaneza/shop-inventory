import { useState, useEffect, useCallback } from 'react';
import { getProducts, postStockCount, getDiscrepancies } from '../api';

function StockPage({ currentUserId }) {
    const [products, setProducts] = useState([]);
    const [productId, setProductId] = useState('');
    const [actualQuantity, setActualQuantity] = useState('');
    const [report, setReport] = useState([]);
    const [flaggedOnly, setFlaggedOnly] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);

    const loadReport = useCallback(async () => {
        try {
            setReport(await getDiscrepancies(flaggedOnly));
        } catch (err) {
            setError(err.message);
        }
    }, [flaggedOnly]);

    useEffect(() => {
        getProducts().then(setProducts).catch(err => setError(err.message));
    }, []);

    useEffect(() => { loadReport(); }, [loadReport]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setMessage(null);

        if (!currentUserId) {
            setError('Select "Acting as" user in the nav bar before entering a count.');
            return;
        }

        try {
            const result = await postStockCount({
                product_id: Number(productId),
                actual_quantity: Number(actualQuantity),
                counted_by: currentUserId,
            });
            setMessage(
                result.flagged
                    ? `Recorded. Discrepancy of ${result.discrepancy} units flagged for ${result.product_name}.`
                    : `Recorded. ${result.product_name} matches expected stock.`
            );
            setProductId('');
            setActualQuantity('');
            loadReport();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="page">
            <h2>Stock Count &amp; Discrepancy Report</h2>
            {error && <p className="error">{error}</p>}
            {message && <p className="success">{message}</p>}

            <form className="card" onSubmit={handleSubmit}>
                <h3>Enter manual stock count</h3>
                <div className="form-row">
                    <select value={productId} onChange={(e) => setProductId(e.target.value)} required>
                        <option value="">Select product...</option>
                        {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (expected: {p.expected_quantity})</option>
                        ))}
                    </select>
                    <input
                        type="number"
                        placeholder="Actual counted quantity"
                        value={actualQuantity}
                        onChange={(e) => setActualQuantity(e.target.value)}
                        required
                    />
                    <button type="submit">Submit count</button>
                </div>
            </form>

            <div className="filter-row">
                <label>
                    <input
                        type="checkbox"
                        checked={flaggedOnly}
                        onChange={(e) => setFlaggedOnly(e.target.checked)}
                    />
                    Show only flagged mismatches
                </label>
            </div>

            <table className="table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Expected before</th>
                        <th>Actual counted</th>
                        <th>Discrepancy</th>
                        <th>Status</th>
                        <th>Counted by</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    {report.map(row => (
                        <tr key={row.id} className={row.flagged ? 'flagged-row' : ''}>
                            <td>{row.product_name}</td>
                            <td>{row.expected_before}</td>
                            <td>{row.actual_quantity}</td>
                            <td>{row.discrepancy > 0 ? `+${row.discrepancy}` : row.discrepancy}</td>
                            <td>{row.flagged ? 'Mismatch' : 'OK'}</td>
                            <td>{row.counted_by_name || '—'}</td>
                            <td>{new Date(row.created_at).toLocaleString()}</td>
                        </tr>
                    ))}
                    {report.length === 0 && (
                        <tr><td colSpan="7">No stock counts recorded yet.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default StockPage;
