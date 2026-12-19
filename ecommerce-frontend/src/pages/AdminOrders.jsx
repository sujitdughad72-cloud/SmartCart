import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Search, Trash2 } from 'lucide-react';
import OrderDetailsModal from '../components/OrderDetailsModal';
import { useToast } from '../context/ToastContext';
import { deleteOrder, getOrders } from '../services/orderService';
import { formatOrderDate, formatPrice, orderErrorMessage } from '../utils/format';

const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

function statusClass(status) {
  return String(status || 'unknown').toLowerCase().replace(/[^a-z0-9-]/g, '-');
}

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const deleteInFlight = useRef(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await getOrders());
      setLoadError('');
    } catch (error) {
      setLoadError(orderErrorMessage(error, 'Could not load orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...orders]
      .filter((order) => {
        const status = String(order.orderStatus || '').toUpperCase();
        const matchesStatus = !statusFilter || status === statusFilter;
        const matchesQuery = !query || [
          order.id, order.deliveryAddress, order.paymentMethod, order.orderStatus,
        ].some((value) => String(value || '').toLowerCase().includes(query));
        return matchesStatus && matchesQuery;
      })
      .sort((a, b) => (new Date(b.orderDate).getTime() || 0) - (new Date(a.orderDate).getTime() || 0));
  }, [orders, search, statusFilter]);
  const statuses = useMemo(() => [...new Set([
    ...ORDER_STATUSES,
    ...orders.map((order) => String(order.orderStatus || '').toUpperCase()).filter(Boolean),
  ])].sort(), [orders]);

  const confirmDelete = async () => {
    if (!pendingDelete || deleteInFlight.current) return;
    deleteInFlight.current = true;
    setDeleting(true);
    try {
      await deleteOrder(pendingDelete.id);
      toast.success(`Order #${pendingDelete.id} permanently deleted.`);
      setPendingDelete(null);
      await loadOrders();
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Could not delete this order.'));
    } finally {
      deleteInFlight.current = false;
      setDeleting(false);
    }
  };

  return (
    <>
      {loadError && (
        <div className="admin-alert error" role="alert">
          <span>{loadError}</span>
          <button className="btn btn-secondary" onClick={loadOrders}>Try again</button>
        </div>
      )}
      <section className="admin-panel card admin-products-panel">
        <div className="admin-table-toolbar">
          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order ID, address or payment"
              aria-label="Search orders"
            />
          </label>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter orders by status">
            <option value="">All statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table admin-orders-table">
            <thead>
              <tr><th>Order</th><th>Date</th><th>Amount</th><th>Payment</th><th>Delivery address</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="admin-table-empty"><Loader2 size={20} className="spin" /> Loading orders…</td></tr>
              ) : filteredOrders.length === 0 ? (
                <tr><td colSpan="7" className="admin-table-empty">{orders.length ? 'No orders match these filters.' : 'No orders found.'}</td></tr>
              ) : filteredOrders.map((order) => {
                const cancelled = String(order.orderStatus || '').toUpperCase() === 'CANCELLED';
                return (
                  <tr key={order.id}>
                    <td><strong>#{order.id}</strong></td>
                    <td>{formatOrderDate(order.orderDate)}</td>
                    <td>{formatPrice(order.totalAmount)}</td>
                    <td>{order.paymentMethod || '—'}</td>
                    <td className="admin-order-address">{order.deliveryAddress || '—'}</td>
                    <td><span className={`admin-status ${statusClass(order.orderStatus)}`}>{order.orderStatus || 'Unknown'}</span></td>
                    <td>
                      <div className="admin-row-actions">
                        <button className="admin-action-button edit" onClick={() => setSelectedOrder(order)}>View details</button>
                        {cancelled && (
                          <button
                            className="admin-action-button danger"
                            onClick={() => setPendingDelete(order)}
                            disabled={deleting}
                            aria-label={`Delete cancelled order ${order.id}`}
                          >
                            <Trash2 size={15} /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />}

      {pendingDelete && (
        <div className="admin-modal-backdrop">
          <section className="admin-confirm-dialog card" role="alertdialog" aria-modal="true" aria-labelledby="delete-order-title">
            <span className="admin-delete-icon"><Trash2 size={22} /></span>
            <h2 id="delete-order-title">Delete order #{pendingDelete.id}?</h2>
            <p>This cancelled order and its order items will be permanently deleted. This cannot be undone.</p>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setPendingDelete(null)} disabled={deleting}>Keep order</button>
              <button className="btn btn-danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? <><Loader2 size={16} className="spin" /> Deleting…</> : <><Trash2 size={16} /> Delete order</>}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
