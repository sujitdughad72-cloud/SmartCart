import { useEffect, useState } from 'react';
import { PackageSearch, RotateCcw, Sparkles, WifiOff } from 'lucide-react';
import EmptyState from './EmptyState';
import ProductCard from './ProductCard';
import ProductSkeleton from './ProductSkeleton';
import { getAiSearchProducts } from '../services/aiService';
import { errorMessage } from '../utils/format';

export default function AIProductSearch({ query }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!query.trim()) {
      setProducts([]);
      setError('');
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    getAiSearchProducts(query.trim())
      .then((results) => {
        if (!cancelled) setProducts(results);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Could not complete AI search.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [query, retry]);

  if (!query.trim()) {
    return (
      <EmptyState
        icon={Sparkles}
        title="Search with AI"
        text="Describe what you need, such as a laptop for programming or wireless headphones."
      />
    );
  }

  if (loading) return <div className="grid"><ProductSkeleton count={4} /></div>;

  if (error) {
    return (
      <EmptyState
        icon={WifiOff}
        title="AI search couldn’t load"
        text={error}
        action={<button className="btn btn-cta" onClick={() => setRetry((value) => value + 1)}><RotateCcw size={16} /> Try again</button>}
      />
    );
  }

  if (!products.length) {
    return <EmptyState icon={PackageSearch} title="No relevant products found" text="Try describing what you’re looking for in a different way." />;
  }

  return <div className="grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
}
