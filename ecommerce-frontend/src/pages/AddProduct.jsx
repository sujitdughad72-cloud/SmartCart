import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Loader2, Upload } from 'lucide-react';
import DescriptionGenerator from '../components/DescriptionGenerator';
import { addProduct, getProducts } from '../services/productService';
import { useToast } from '../context/ToastContext';
import { errorMessage, toBackendDate } from '../utils/format';

const EMPTY = {
  name: '', description: '', brand: '', price: '', category: '',
  releaseDate: '', productAvailable: true, stockQuantity: '',
};
const MAX_IMAGE_MB = 5;

function validate(f, file) {
  const e = {};
  if (!f.name.trim()) e.name = 'Enter the product name.';
  if (!f.brand.trim()) e.brand = 'Enter the brand.';
  if (!f.description.trim()) e.description = 'Enter a description.';
  if (!f.category.trim()) e.category = 'Enter a category.';
  if (f.price === '' || Number(f.price) <= 0) e.price = 'Enter a price greater than 0.';
  if (!f.releaseDate) e.releaseDate = 'Choose a release date.';
  if (f.stockQuantity === '' || !Number.isInteger(Number(f.stockQuantity)) || Number(f.stockQuantity) < 0)
    e.stockQuantity = 'Enter a whole number, 0 or more.';
  if (!file) e.image = 'Upload a product image.';
  else if (!file.type.startsWith('image/')) e.image = 'The file must be an image.';
  else if (file.size > MAX_IMAGE_MB * 1024 * 1024) e.image = `Image must be under ${MAX_IMAGE_MB} MB.`;
  return e;
}

function Field({ label, error, children }) {
  return (
    <label className={`field ${error ? 'invalid' : ''}`}>
      <span>{label}</span>
      {children}
      {error && <small role="alert">{error}</small>}
    </label>
  );
}

export default function AddProduct() {
  const navigate = useNavigate();
  const toast = useToast();
  const fileInput = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [knownCategories, setKnownCategories] = useState([]);

  useEffect(() => {
    getProducts()
      .then((list) => setKnownCategories([...new Set(list.map((p) => p.category).filter(Boolean))]))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const onFile = (e) => {
    const picked = e.target.files?.[0] || null;
    setFile(picked);
    if (errors.image) setErrors((er) => ({ ...er, image: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form, file);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error('Fix the highlighted fields and try again.');
      return;
    }
    const product = {
      name: form.name.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      releaseDate: toBackendDate(form.releaseDate),
      productAvailable: form.productAvailable,
      stockQuantity: Number(form.stockQuantity),
    };
    setSubmitting(true);
    try {
      await addProduct(product, file);
      toast.success(`${product.name} was added`);
      setForm(EMPTY);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      navigate('/admin/products');
    } catch (err) {
      toast.error(errorMessage(err, 'The product could not be added.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container section narrow">
      <h2 className="page-title">Add a product</h2>
      <form className="card form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Product name" error={errors.name}>
            <input value={form.name} onChange={set('name')} maxLength={120} />
          </Field>
          <Field label="Brand" error={errors.brand}>
            <input value={form.brand} onChange={set('brand')} maxLength={80} />
          </Field>
          <Field label="Price (₹)" error={errors.price}>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={form.price} onChange={set('price')} />
          </Field>
          <Field label="Category" error={errors.category}>
            <input list="categories" value={form.category} onChange={set('category')} maxLength={60} />
            <datalist id="categories">{knownCategories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Release date" error={errors.releaseDate}>
            <input type="date" max={today} value={form.releaseDate} onChange={set('releaseDate')} />
          </Field>
          <Field label="Stock quantity" error={errors.stockQuantity}>
            <input type="number" min="0" step="1" inputMode="numeric" value={form.stockQuantity} onChange={set('stockQuantity')} />
          </Field>
        </div>

        <div className={`field ${errors.description ? 'invalid' : ''}`}>
          <div className="field-heading">
            <label htmlFor="add-product-description">Description</label>
            <DescriptionGenerator
              name={form.name}
              category={form.category}
              onGenerated={(description) => setForm((current) => ({ ...current, description }))}
            />
          </div>
          <textarea
            id="add-product-description"
            rows={4}
            value={form.description}
            onChange={set('description')}
          />
          {errors.description && <small role="alert">{errors.description}</small>}
        </div>

        <label className="check">
          <input type="checkbox" checked={form.productAvailable} onChange={set('productAvailable')} />
          Product is available for sale
        </label>

        <div className={`field ${errors.image ? 'invalid' : ''}`}>
          <span>Product image</span>
          <div className="upload">
            <div className="upload-preview">
              {preview ? <img src={preview} alt="Selected product preview" /> : <ImagePlus size={36} />}
            </div>
            <div>
              <input ref={fileInput} id="imageFile" type="file" accept="image/*" onChange={onFile} hidden />
              <label htmlFor="imageFile" className="btn btn-secondary"><Upload size={16} /> {file ? 'Change image' : 'Choose image'}</label>
              <p className="muted">{file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : `JPG, PNG or WebP, up to ${MAX_IMAGE_MB} MB`}</p>
            </div>
          </div>
          {errors.image && <small role="alert">{errors.image}</small>}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin')} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn-cta" disabled={submitting}>
            {submitting ? <><Loader2 size={16} className="spin" /> Saving…</> : 'Add product'}
          </button>
        </div>
      </form>
    </section>
  );
}
