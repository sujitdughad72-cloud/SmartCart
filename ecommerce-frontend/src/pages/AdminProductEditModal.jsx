import { useEffect, useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import DescriptionGenerator from '../components/DescriptionGenerator';
import ProductImage from '../components/ProductImage';
import { useToast } from '../context/ToastContext';
import { updateProduct } from '../services/productService';
import { errorMessage, toBackendDate, toDateInputValue } from '../utils/format';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function initialForm(product) {
  return {
    name: product.name || '',
    description: product.description || '',
    brand: product.brand || '',
    price: product.price ?? '',
    category: product.category || '',
    releaseDate: toDateInputValue(product.releaseDate),
    productAvailable: Boolean(product.productAvailable),
    stockQuantity: product.stockQuantity ?? 0,
  };
}

function imageErrorFor(file) {
  if (!IMAGE_TYPES.has(file.type)) return 'Choose a JPG, PNG or WebP image.';
  if (file.size > MAX_IMAGE_BYTES) return 'Image must be 5 MB or smaller.';
  return '';
}

export default function AdminProductEditModal({ product, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState(() => initialForm(product));
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageError, setImageError] = useState('');
  const [saving, setSaving] = useState(false);
  const submissionInFlight = useRef(false);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview('');
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const change = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const chooseImage = (event) => {
    const file = event.target.files?.[0] || null;
    if (file) {
      const error = imageErrorFor(file);
      if (error) {
        setImageFile(null);
        setImageError(error);
        toast.error(error);
        event.target.value = '';
        return;
      }
    }
    setImageFile(file);
    setImageError('');
  };

  const save = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current) return;
    if (imageFile) {
      const error = imageErrorFor(imageFile);
      if (error) {
        setImageError(error);
        toast.error(error);
        return;
      }
    }

    const productData = {
      name: form.name.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      releaseDate: toBackendDate(form.releaseDate),
      productAvailable: form.productAvailable,
      stockQuantity: Number(form.stockQuantity),
    };

    submissionInFlight.current = true;
    setSaving(true);
    try {
      await updateProduct(product.id, productData, imageFile);
      toast.success(`${productData.name} updated successfully`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not update this product.'));
    } finally {
      submissionInFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="admin-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="admin-modal card" role="dialog" aria-modal="true" aria-labelledby="edit-product-title">
        <div className="admin-modal-heading">
          <div>
            <p className="admin-eyebrow">Product management</p>
            <h2 id="edit-product-title">Edit product</h2>
          </div>
          <button type="button" className="admin-icon-button" onClick={onClose} disabled={saving} aria-label="Close edit form">
            <X size={20} />
          </button>
        </div>

        <form className="form admin-product-form" onSubmit={save}>
          <div className="form-grid">
            <label className="field"><span>Product name</span><input name="name" value={form.name} onChange={change} required maxLength={120} /></label>
            <label className="field"><span>Brand</span><input name="brand" value={form.brand} onChange={change} required maxLength={80} /></label>
            <label className="field"><span>Price (₹)</span><input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={change} required /></label>
            <label className="field"><span>Category</span><input name="category" value={form.category} onChange={change} required maxLength={60} /></label>
            <label className="field"><span>Release date</span><input name="releaseDate" type="date" value={form.releaseDate} onChange={change} required /></label>
            <label className="field"><span>Stock quantity</span><input name="stockQuantity" type="number" min="0" step="1" value={form.stockQuantity} onChange={change} required /></label>
          </div>
          <div className="field">
            <div className="field-heading">
              <label htmlFor={`admin-edit-description-${product.id}`}>Description</label>
              <DescriptionGenerator
                name={form.name}
                category={form.category}
                onGenerated={(description) => setForm((current) => ({ ...current, description }))}
              />
            </div>
            <textarea
              id={`admin-edit-description-${product.id}`}
              name="description"
              rows={3}
              value={form.description}
              onChange={change}
              required
            />
          </div>
          <label className="check"><input name="productAvailable" type="checkbox" checked={form.productAvailable} onChange={change} /> Product is available for sale</label>

          <div className={`field ${imageError ? 'invalid' : ''}`}>
            <span>Product image</span>
            <div className="upload">
              <div className="upload-preview">
                {imagePreview
                  ? <img src={imagePreview} alt="Selected product preview" />
                  : <ProductImage productId={product.id} alt={`${product.name} current image`} />}
              </div>
              <div>
                <input
                  id={`admin-edit-image-${product.id}`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={chooseImage}
                  hidden
                  disabled={saving}
                />
                <label htmlFor={`admin-edit-image-${product.id}`} className="btn btn-secondary">
                  <Upload size={16} /> Change Image
                </label>
                <p className="muted">{imageFile ? `${imageFile.name} · ${(imageFile.size / 1024).toFixed(0)} KB` : 'JPG, PNG or WebP, up to 5 MB'}</p>
              </div>
            </div>
            {imageError && <small role="alert">{imageError}</small>}
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-cta" disabled={saving}>
              {saving ? <><Loader2 size={16} className="spin" /> Saving…</> : 'Save Changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
