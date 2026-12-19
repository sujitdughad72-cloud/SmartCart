import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import ProductImage from './ProductImage';
import { useToast } from '../context/ToastContext';
import { getOrderItems } from '../services/orderService';
import { errorMessage, formatPrice } from '../utils/format';

const ORDER_STEPS = ['PLACED', 'CONFIRMED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

function OrderTimeline({ status }) {
  const currentStatus = String(status || '').toUpperCase();
  const currentIndex = ORDER_STEPS.indexOf(currentStatus);
  const cancelled = currentStatus === 'CANCELLED';

  return (
    <section className="order-timeline" aria-label={`Order status: ${currentStatus || 'unknown'}`}>
      <h3>Order status</h3>
      <ol>
        {ORDER_STEPS.map((step, index) => (
          <li
            key={step}
            className={`${index <= currentIndex ? 'complete' : ''} ${index === currentIndex ? 'current' : ''}`}
          >
            <span className="order-timeline-dot" />
            <span>{step.replace(/_/g, ' ')}</span>
          </li>
        ))}
        {cancelled && <li className="cancelled current"><span className="order-timeline-dot" /><span>Cancelled</span></li>}
      </ol>
      {currentIndex === -1 && !cancelled && <p className="muted">Current status: {currentStatus || 'Unknown'}</p>}
    </section>
  );
}

export default function OrderDetailsModal({ order, onClose }) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getOrderItems(order.id)
      .then((result) => { if (active) setItems(result); })
      .catch((error) => {
        if (active) toast.error(errorMessage(error, 'Could not load the products in this order.'));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [order.id, toast]);

  return (
    <div className="order-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="card order-detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
        <div className="order-detail-heading">
          <div>
            <p className="eyebrow">Order details</p>
            <h2 id="order-detail-title">Order #{order.id}</h2>
          </div>
          <button type="button" className="icon-btn order-modal-close" onClick={onClose} aria-label="Close order details"><X size={20} /></button>
        </div>
        <OrderTimeline status={order.orderStatus} />
        {loading ? (
          <p className="checkout-loading"><Loader2 size={18} className="spin" /> Loading ordered products…</p>
        ) : items.length === 0 ? (
          <p className="order-detail-empty">No products were found for this order.</p>
        ) : (
          <div className="order-detail-items">
            {items.map((item) => (
              <article className="order-detail-item" key={item.id}>
                <ProductImage productId={item.productId} alt={item.productName} className="order-item-image" />
                <div className="order-detail-product">
                  <strong>{item.productName}</strong>
                  <span>Quantity: {item.quantity}</span>
                  <span>{formatPrice(item.price)} each</span>
                </div>
                <strong className="order-detail-subtotal">{formatPrice(Number(item.price) * Number(item.quantity))}</strong>
              </article>
            ))}
          </div>
        )}
        <div className="order-detail-total"><span>Order total</span><strong>{formatPrice(order.totalAmount)}</strong></div>
      </section>
    </div>
  );
}
