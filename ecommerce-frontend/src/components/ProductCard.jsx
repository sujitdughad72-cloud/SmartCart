import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import AddToCartButton from './AddToCartButton';
import WishlistButton from './WishlistButton';
import { formatPrice, isInStock } from '../utils/format';

export default function ProductCard({ product }) {
  const available = isInStock(product);
  return (
    <article className="card product-card">
      <div className="product-card-media-wrap">
        <Link to={`/product/${product.id}`} className="product-card-media" aria-label={product.name}>
          <ProductImage productId={product.id} alt={product.name} />
        </Link>
        <WishlistButton product={product} />
      </div>
      <div className="product-card-body">
        <p className="product-brand">{product.brand}</p>
        <h3 className="product-name"><Link to={`/product/${product.id}`}>{product.name}</Link></h3>
        <p className="price">{formatPrice(product.price)}</p>
        <p className={`stock ${available ? 'in' : 'out'}`}>
          {available ? 'In stock' : 'Currently unavailable'}
        </p>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}
