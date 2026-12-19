import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, PackageCheck, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../utils/format';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const amount = location.state?.totalAmount ?? searchParams.get('amount');

  return (
    <main className="container section confirmation-page">
      <section className="card confirmation-card">
        <div className="confirmation-icon"><CheckCircle2 size={42} /></div>
        <p className="confirmation-eyebrow">Order confirmed</p>
        <h1>Thank you for your order!</h1>
        <p className="confirmation-message">Your order has been placed successfully. Payment is due on delivery.</p>
        <div className="confirmation-details">
          <div><span>Order ID</span><strong>#{location.state?.orderId ?? orderId}</strong></div>
          <div><span>Total amount</span><strong>{amount == null ? '—' : formatPrice(amount)}</strong></div>
          <div><span>Payment method</span><strong>Cash on Delivery</strong></div>
        </div>
        <div className="confirmation-actions">
          <Link className="btn btn-cta" to="/"><ShoppingBag size={17} /> Continue shopping</Link>
          <Link className="btn btn-secondary" to="/orders"><PackageCheck size={17} /> View my orders</Link>
        </div>
      </section>
    </main>
  );
}
