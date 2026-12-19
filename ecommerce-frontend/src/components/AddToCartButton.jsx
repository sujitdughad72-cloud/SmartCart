import { ShoppingCart, Loader2, Ban } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { isInStock } from '../utils/format';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AddToCartButton({ product, large = false }) {
  const { addToCart, busy } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const available = isInStock(product);
  const working = busy.has(`p${product.id}`);

  return (
    <button
      type="button"
      className={`btn btn-cta ${large ? 'btn-lg' : 'btn-sm'}`}
      disabled={!available || working}
      onClick={(e) => {
        e.preventDefault();
        if (!isAuthenticated) {
          navigate('/login', { state: { from: location } });
          return;
        }
        addToCart(product);
      }}
    >
      {working ? <Loader2 size={16} className="spin" /> : available ? <ShoppingCart size={16} /> : <Ban size={16} />}
      {available ? (working ? 'Adding…' : 'Add to cart') : 'Unavailable'}
    </button>
  );
}
