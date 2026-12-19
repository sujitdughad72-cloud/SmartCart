import { ArrowDown } from 'lucide-react';

export default function Hero({ productCount, brandCount, categoryCount, loaded }) {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-copy">
          <h1>Find it. Add it. Done.</h1>
          <p>Browse the full catalogue, filter by category and see what is in stock right now.</p>
          <a href="#products" className="btn btn-cta btn-lg">Browse products <ArrowDown size={18} /></a>
        </div>
        {loaded && (
          <dl className="hero-stats">
            <div><dt>Products</dt><dd>{productCount}</dd></div>
            <div><dt>Brands</dt><dd>{brandCount}</dd></div>
            <div><dt>Categories</dt><dd>{categoryCount}</dd></div>
          </dl>
        )}
      </div>
    </section>
  );
}
