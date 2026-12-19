import { Link } from 'react-router-dom';
import { Heart, Loader2, RotateCcw, WifiOff } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ProductImage from '../components/ProductImage';
import { useWishlist } from '../context/WishlistContext';
import { isInStock, formatPrice } from '../utils/format';

export default function Wishlist() {
  const { items, loading, loadError, busy, remove, moveToCart, clear, refresh } = useWishlist();
  const clearing = busy.has('clear');

  if (loading) {
    return (
      <main className="container section">
        <h1 className="page-title">Wishlist</h1>
        <div className="card wishlist-row" aria-hidden="true">
          <div className="wishlist-thumb skeleton" />
          <div className="wishlist-info"><div className="skeleton sk-line" /><div className="skeleton sk-line short" /></div>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="container section">
        <EmptyState icon={WifiOff} title="Your wishlist didn’t load" text={loadError}
          action={<button className="btn btn-cta" onClick={refresh}><RotateCcw size={16} /> Try again</button>} />
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="container section">
        <EmptyState icon={Heart} title="Your wishlist is empty" text="Save products you like and find them here later."
          action={<Link className="btn btn-cta btn-lg" to="/">Explore products</Link>} />
      </main>
    );
  }

  return (
    <main className="container section">
      <div className="wishlist-heading">
        <h1 className="page-title">Wishlist <span className="muted">({items.length})</span></h1>
        <button className="link-btn danger" onClick={clear} disabled={clearing}>
          {clearing ? <Loader2 size={16} className="spin" /> : <Heart size={16} />} Clear wishlist
        </button>
      </div>
      <section className="wishlist-list" aria-label="Saved products">
        {items.map((item) => {
          const product = item.product;
          if (!product) return null;
          const working = busy.has(`item-${item.id}`);
          const available = isInStock(product);
          return (
            <article key={item.id} className={`card wishlist-row ${working ? 'is-busy' : ''}`}>
              <Link to={`/product/${product.id}`} className="wishlist-thumb">
                <ProductImage productId={product.id} alt={product.name} />
              </Link>
              <div className="wishlist-info">
                <p className="product-brand">{product.brand}</p>
                <h2><Link to={`/product/${product.id}`}>{product.name}</Link></h2>
                <p className="price">{formatPrice(product.price)}</p>
                <p className={`stock ${available ? 'in' : 'out'}`}>{available ? 'In stock' : 'Currently unavailable'}</p>
                <div className="wishlist-actions">
                  <button className="btn btn-cta" onClick={() => moveToCart(item)} disabled={working}>
                    {working ? <Loader2 size={16} className="spin" /> : null} Move to Cart
                  </button>
                  <button className="link-btn danger" onClick={() => remove(item)} disabled={working}>Remove</button>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
