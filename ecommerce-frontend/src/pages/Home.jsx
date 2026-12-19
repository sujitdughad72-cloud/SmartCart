import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, WifiOff, RotateCcw, Sparkles } from 'lucide-react';
import Hero from '../components/Hero';
import FilterBar from '../components/FilterBar';
import ProductCard from '../components/ProductCard';
import ProductSkeleton from '../components/ProductSkeleton';
import EmptyState from '../components/EmptyState';
import AIProductSearch from '../components/AIProductSearch';
import { getProducts, PRODUCT_UPDATED_EVENT } from '../services/productService';
import { errorMessage } from '../utils/format';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').trim().toLowerCase();
  const searchQuery = params.get('q') || '';
  const aiMode = params.get('mode') === 'ai';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(errorMessage(err, 'Could not load products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onProductUpdated = (event) => {
      const updatedProduct = event.detail;
      if (updatedProduct?.id == null) return;
      setProducts((current) => current.map((product) =>
        String(product.id) === String(updatedProduct.id) ? updatedProduct : product,
      ));
    };
    window.addEventListener(PRODUCT_UPDATED_EVENT, onProductUpdated);
    return () => window.removeEventListener(PRODUCT_UPDATED_EVENT, onProductUpdated);
  }, []);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(),
    [products],
  );
  const brandCount = useMemo(() => new Set(products.map((p) => p.brand).filter(Boolean)).size, [products]);

  const visible = useMemo(() => {
    let list = products.filter((p) => {
      if (q && !`${p.name} ${p.brand}`.toLowerCase().includes(q)) return false;
      if (category && p.category !== category) return false;
      if (inStockOnly && !(p.productAvailable && (p.stockQuantity ?? 1) > 0)) return false;
      return true;
    });
    if (sort) list = [...list].sort((a, b) => (sort === 'asc' ? a.price - b.price : b.price - a.price));
    return list;
  }, [products, q, category, inStockOnly, sort]);

  const resetFilters = () => {
    setCategory(''); setSort(''); setInStockOnly(false); setParams({});
  };

  return (
    <>
      <Hero
        loaded={!loading && !error}
        productCount={products.length}
        brandCount={brandCount}
        categoryCount={categories.length}
      />
      <main className="container section" id="products">
        {!error && !aiMode && (
          <FilterBar
            categories={categories}
            category={category} onCategory={setCategory}
            sort={sort} onSort={setSort}
            inStockOnly={inStockOnly} onInStockOnly={setInStockOnly}
            total={visible.length}
          />
        )}
        {aiMode && searchQuery && <p className="search-note ai-search-note"><Sparkles size={16} /> AI-powered results for “{searchQuery}”</p>}
        {!aiMode && q && !error && <p className="search-note">Showing results for “{params.get('q')}”</p>}

        {aiMode ? (
          <AIProductSearch query={searchQuery} />
        ) : error ? (
          <EmptyState
            icon={WifiOff}
            title="Products didn’t load"
            text={error}
            action={<button className="btn btn-cta" onClick={load}><RotateCcw size={16} /> Try again</button>}
          />
        ) : loading ? (
          <div className="grid"><ProductSkeleton /></div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={products.length ? 'No products match your filters' : 'No products yet'}
            text={products.length ? 'Try a different search or clear the filters.' : 'Add the first product to start the catalogue.'}
            action={products.length ? <button className="btn btn-cta" onClick={resetFilters}>Clear filters</button> : null}
          />
        ) : (
          <div className="grid">
            {visible.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </main>
    </>
  );
}
