import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import ProductCard from './ProductCard';
import ProductSkeleton from './ProductSkeleton';
import { getRecommendations } from '../services/aiService';
import { errorMessage } from '../utils/format';

export default function ProductRecommendations({ productId }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setProducts([]);
    setLoading(true);
    setError('');
    getRecommendations(productId)
      .then((results) => {
        if (!cancelled) {
          setProducts(results.filter((product) => String(product.id) !== String(productId)));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Could not load recommendations.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [productId]);

  if (!loading && !products.length && !error) return null;

  return (
    <section className="recommendations">
      <div className="recommendations-heading">
        <div>
          <p className="eyebrow"><Sparkles size={16} /> Picked for you</p>
          <h2>Similar Products</h2>
        </div>
      </div>
      {loading ? (
        <div className="grid"><ProductSkeleton count={4} /></div>
      ) : error ? (
        <p className="recommendations-error" role="status">{error}</p>
      ) : (
        <div className="grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      )}
    </section>
  );
}
