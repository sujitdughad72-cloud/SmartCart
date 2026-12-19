import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Tag, Boxes, SearchX } from 'lucide-react';
import ProductImage from '../components/ProductImage';
import AddToCartButton from '../components/AddToCartButton';
import WishlistButton from '../components/WishlistButton';
import EmptyState from '../components/EmptyState';
import ProductRecommendations from '../components/ProductRecommendations';
import { getProduct } from '../services/productService';
import { errorMessage, formatDate, formatPrice, isInStock } from '../utils/format';

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setProduct(null);
    setError('');
    getProduct(id)
      .then((p) => !cancelled && setProduct(p))
      .catch((err) => !cancelled && setError(err?.response?.status === 404 ? 'This product does not exist.' : errorMessage(err, 'Could not load this product.')))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <main className="container section">
        <div className="details card" aria-hidden="true">
          <div className="details-media skeleton" />
          <div className="details-info">
            <div className="skeleton sk-line short" /><div className="skeleton sk-line" />
            <div className="skeleton sk-line" /><div className="skeleton sk-line short" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="container section">
        <EmptyState icon={SearchX} title="Product not found" text={error}
          action={<Link className="btn btn-cta" to="/">Back to shop</Link>} />
      </main>
    );
  }

  const available = isInStock(product);

  return (
    <main className="container section">
      <Link to="/" className="back-link"><ArrowLeft size={18} /> Back to products</Link>
      <div className="details card">
        <div className="details-media">
          <ProductImage productId={product.id} alt={product.name} />
        </div>
        <div className="details-info">
          <p className="product-brand">{product.brand}</p>
          <div className="details-title">
            <h1>{product.name}</h1>
            <WishlistButton product={product} />
          </div>
          <p className="price price-lg">{formatPrice(product.price)}</p>
          <p className="muted">Inclusive of all taxes</p>
          <p className="description">{product.description}</p>

          <ul className="facts">
            <li><Tag size={18} /><span>Category</span><strong>{product.category || '—'}</strong></li>
            <li><Calendar size={18} /><span>Released</span><strong>{formatDate(product.releaseDate)}</strong></li>
            <li><Boxes size={18} /><span>Stock</span><strong>{product.stockQuantity ?? '—'} units</strong></li>
          </ul>

          <p className={`stock stock-lg ${available ? 'in' : 'out'}`}>
            {available ? 'In stock' : 'Currently unavailable'}
          </p>
          <AddToCartButton product={product} large />
        </div>
      </div>
      <ProductRecommendations productId={product.id} />
    </main>
  );
}
