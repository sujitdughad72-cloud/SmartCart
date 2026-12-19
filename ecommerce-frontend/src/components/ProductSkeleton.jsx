export default function ProductSkeleton({ count = 8 }) {
  return Array.from({ length: count }, (_, i) => (
    <div className="card product-card" key={i} aria-hidden="true">
      <div className="product-card-media skeleton" />
      <div className="product-card-body">
        <div className="skeleton sk-line short" />
        <div className="skeleton sk-line" />
        <div className="skeleton sk-line short" />
        <div className="skeleton sk-btn" />
      </div>
    </div>
  ));
}
