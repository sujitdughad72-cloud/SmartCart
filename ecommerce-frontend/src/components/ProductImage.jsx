import { useEffect, useState } from 'react';
import placeholder from '../assets/placeholder.svg';
import { PRODUCT_IMAGE_UPDATED_EVENT, productImageUrl } from '../services/productService';

export default function ProductImage({ productId, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  const [, setImageRevision] = useState(0);

  useEffect(() => {
    setFailed(false);
    const onImageUpdated = (event) => {
      if (String(event.detail?.productId) !== String(productId)) return;
      setFailed(false);
      setImageRevision((revision) => revision + 1);
    };
    window.addEventListener(PRODUCT_IMAGE_UPDATED_EVENT, onImageUpdated);
    return () => window.removeEventListener(PRODUCT_IMAGE_UPDATED_EVENT, onImageUpdated);
  }, [productId]);

  return (
    <img
      className={className}
      src={failed || productId == null ? placeholder : productImageUrl(productId)}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
