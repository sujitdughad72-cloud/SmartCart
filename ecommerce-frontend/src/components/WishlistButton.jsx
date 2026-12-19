import { Heart, Loader2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';

export default function WishlistButton({ product, className = '' }) {
  const { isSaved, toggle, busy } = useWishlist();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const saved = isSaved(product.id);
  const working = busy.has(`product-${product.id}`);

  return (
    <button
      type="button"
      className={`wishlist-toggle ${className}`}
      onClick={() => {
        if (!isAuthenticated) {
          navigate('/login', { state: { from: location } });
          return;
        }
        toggle(product);
      }}
      disabled={working}
      aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
      aria-pressed={saved}
      title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      {working ? <Loader2 size={20} className="spin" /> : <Heart size={20} fill={saved ? 'currentColor' : 'none'} />}
    </button>
  );
}
