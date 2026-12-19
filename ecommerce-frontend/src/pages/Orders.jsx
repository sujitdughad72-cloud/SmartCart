import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ClipboardList, Loader2, Package, RotateCcw } from 'lucide-react';
import OrderDetailsModal from '../components/OrderDetailsModal';
import { useToast } from '../context/ToastContext';
import { cancelOrder, getOrder, getOrders } from '../services/orderService';
import { getProducts, PRODUCTS_CHANGED_EVENT } from '../services/productService';
import { formatOrderDate, formatPrice, orderErrorMessage } from '../utils/format';

function statusClass(status) {
  return String(status || 'unknown').toLowerCase().replace(/[^a-z0-9-]/g, '-');
}

function canCancel(order) {
  return ['PLACED', 'CONFIRMED'].includes(String(order.orderStatus || '').toUpperCase());
}

export default function Orders() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [pendingCancel, setPendingCancel] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);
  const cancelInFlight = useRef(false);

  const refreshOrders = useCallback(async () => {
    try {
      const result = await getOrders();
      setOrders(result);
      setLoadError('');
      return result;
    } catch (error) {
      setLoadError(orderErrorMessage(error, 'Could not load your orders.'));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refreshOrders(); }, [refreshOrders]);

  useEffect(() => {
    if (!orderId) {
      setSelectedOrder(null);
      return;
    }
    const listedOrder = orders.find((order) => String(order.id) === orderId);
    if (listedOrder) {
      setSelectedOrder(listedOrder);
      return;
    }
    if (loading) return;
    let active = true;
    getOrder(orderId)
      .then((order) => { if (active) setSelectedOrder(order); })
      .catch((error) => {
        if (active) {
          toast.error(orderErrorMessage(error, 'Could not load that order.'));
          navigate('/orders', { replace: true });
        }
      });
    return () => { active = false; };
  }, [loading, navigate, orderId, orders, toast]);

  const sortedOrders = useMemo(() => [...orders].sort((a, b) => {
    const dateB = new Date(b.orderDate).getTime() || 0;
    const dateA = new Date(a.orderDate).getTime() || 0;
    return dateB - dateA;
  }), [orders]);

  const confirmCancel = async () => {
    if (!pendingCancel || cancelInFlight.current) return;
    cancelInFlight.current = true;
    setCancelingId(pendingCancel.id);
    try {
      await cancelOrder(pendingCancel.id);
      setPendingCancel(null);
      toast.success(`Order #${pendingCancel.id} cancelled.`);
      window.dispatchEvent(new CustomEvent(PRODUCTS_CHANGED_EVENT));
      const [latestOrders, stockResult] = await Promise.allSettled([
        refreshOrders(),
        getProducts(),
      ]);
      if (stockResult.status === 'rejected') {
        toast.error('The order was cancelled, but product stock could not be refreshed.');
      }
      if (latestOrders.status === 'rejected' || latestOrders.value === null) {
        toast.error('The order was cancelled, but the order list could not be refreshed.');
      }
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Could not cancel this order.'));
    } finally {
      cancelInFlight.current = false;
      setCancelingId(null);
    }
  };

  return (
    <main className="container section orders-page">
      <div className="orders-page-heading">
        <div>
          <p className="eyebrow"><ClipboardList size={16} /> Account</p>
          <h1 className="page-title">My Orders</h1>
          <p className="muted">Review your purchases and track their status.</p>
        </div>
        <Link to="/" className="btn btn-secondary"><Package size={17} /> Continue shopping</Link>
      </div>

      {loading ? (
        <section className="card orders-state"><Loader2 size={22} className="spin" /> Loading your orders…</section>
      ) : loadError ? (
        <section className="card orders-state orders-error" role="alert">
          <p>{loadError}</p>
          <button className="btn btn-secondary" onClick={() => { setLoading(true); refreshOrders(); }}>
            <RotateCcw size={16} /> Try again
          </button>
        </section>
      ) : sortedOrders.length === 0 ? (
        <section className="card orders-state orders-empty">
          <span className="empty-icon"><Package size={30} /></span>
          <h2>No orders yet</h2>
          <p>Your placed orders will appear here.</p>
          <Link to="/" className="btn btn-cta">Start shopping</Link>
        </section>
      ) : (
        <div className="orders-list">
          {sortedOrders.map((order) => (
            <article className="card order-card" key={order.id}>
              <div className="order-card-top">
                <div><span className="order-meta-label">Order ID</span><strong>#{order.id}</strong></div>
                <span className={`order-status ${statusClass(order.orderStatus)}`}>{order.orderStatus || 'Unknown'}</span>
              </div>
              <dl className="order-card-details">
                <div><dt>Order date</dt><dd>{formatOrderDate(order.orderDate)}</dd></div>
                <div><dt>Total amount</dt><dd>{formatPrice(order.totalAmount)}</dd></div>
                <div><dt>Payment method</dt><dd>{order.paymentMethod || '—'}</dd></div>
                <div className="order-address-detail"><dt>Delivery address</dt><dd>{order.deliveryAddress || '—'}</dd></div>
              </dl>
              <div className="order-card-actions">
                <Link to={`/orders/${encodeURIComponent(order.id)}`} className="btn btn-secondary">View Details</Link>
                {canCancel(order) && (
                  <button
                    className="btn btn-danger"
                    onClick={() => setPendingCancel(order)}
                    disabled={cancelingId === order.id}
                  >
                    {cancelingId === order.id ? <><Loader2 size={16} className="spin" /> Cancelling…</> : 'Cancel Order'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={() => navigate('/orders')} />}

      {pendingCancel && (
        <div className="order-modal-backdrop">
          <section className="card order-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cancel-order-title">
            <h2 id="cancel-order-title">Cancel order #{pendingCancel.id}?</h2>
            <p>This order will be cancelled and its items returned to inventory.</p>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setPendingCancel(null)} disabled={cancelingId != null}>Keep order</button>
              <button className="btn btn-danger" onClick={confirmCancel} disabled={cancelingId != null}>
                {cancelingId != null ? <><Loader2 size={16} className="spin" /> Cancelling…</> : 'Confirm cancellation'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
