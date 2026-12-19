import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft, WifiOff, RotateCcw, MapPin, Loader2 } from 'lucide-react';
import ProductImage from '../components/ProductImage';
import EmptyState from '../components/EmptyState';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import * as addressApi from '../services/addressService';
import { ADDRESS_SELECTION_STORAGE_KEY } from '../services/addressService';
import { errorMessage, formatPrice } from '../utils/format';

function getStoredAddressId() {
  try {
    return localStorage.getItem(ADDRESS_SELECTION_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export default function Cart() {
  const { items, loading, loadError, busy, count, total, updateQuantity, removeItem, clear, refresh } = useCart();
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressError, setAddressError] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState(getStoredAddressId);

  useEffect(() => {
    let active = true;
    addressApi.getAddresses()
      .then((list) => {
        if (active) {
          setAddresses(list);
          setAddressError('');
        }
      })
      .catch((error) => {
        if (active) {
          const message = errorMessage(error, 'Could not load your saved addresses.');
          setAddressError(message);
          toast.error(message);
        }
      })
      .finally(() => { if (active) setAddressesLoading(false); });
    return () => { active = false; };
  }, [toast]);

  const selectedAddress = addresses.find((address) => String(address.id) === selectedAddressId);

  const chooseAddress = (event) => {
    const id = event.target.value;
    setSelectedAddressId(id);
    try {
      if (id) localStorage.setItem(ADDRESS_SELECTION_STORAGE_KEY, id);
      else localStorage.removeItem(ADDRESS_SELECTION_STORAGE_KEY);
    } catch { /* storage is optional */ }
  };

  if (loading) {
    return (
      <main className="container section">
        <h1 className="page-title">Shopping cart</h1>
        <div className="card cart-row" aria-hidden="true"><div className="cart-thumb skeleton" /><div className="cart-info"><div className="skeleton sk-line" /><div className="skeleton sk-line short" /></div></div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="container section">
        <EmptyState icon={WifiOff} title="Your cart didn’t load" text={loadError}
          action={<button className="btn btn-cta" onClick={refresh}><RotateCcw size={16} /> Try again</button>} />
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="container section">
        <EmptyState icon={ShoppingBag} title="Your cart is empty"
          text="Products you add will wait here, even if you close the page."
          action={<Link className="btn btn-cta btn-lg" to="/">Start shopping</Link>} />
      </main>
    );
  }

  return (
    <main className="container section">
      <h1 className="page-title">Shopping cart</h1>
      <div className="cart-layout">
        <section className="cart-list" aria-label="Cart items">
          {items.map((item) => {
            const working = busy.has(`c${item.id}`);
            return (
              <article key={item.id} className={`card cart-row ${working ? 'is-busy' : ''}`}>
                <Link to={`/product/${item.productId}`} className="cart-thumb">
                  <ProductImage productId={item.productId} alt={item.productName} />
                </Link>
                <div className="cart-info">
                  <h2><Link to={`/product/${item.productId}`}>{item.productName}</Link></h2>
                  <p className="price">{formatPrice(item.price)}</p>
                  <div className="cart-controls">
                    <div className="qty" role="group" aria-label={`Quantity for ${item.productName}`}>
                      <button onClick={() => updateQuantity(item, item.quantity - 1)} disabled={working || item.quantity <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
                      <output>{item.quantity}</output>
                      <button onClick={() => updateQuantity(item, item.quantity + 1)} disabled={working} aria-label="Increase quantity"><Plus size={16} /></button>
                    </div>
                    <button className="link-btn danger" onClick={() => removeItem(item)} disabled={working}><Trash2 size={16} /> Remove</button>
                  </div>
                </div>
                <div className="cart-subtotal">
                  <span className="muted">Subtotal</span>
                  <strong>{formatPrice(item.price * item.quantity)}</strong>
                </div>
              </article>
            );
          })}
          <div className="cart-footer-actions">
            <Link to="/" className="btn btn-secondary"><ArrowLeft size={16} /> Continue shopping</Link>
            <button className="link-btn danger" onClick={clear} disabled={busy.has('clear')}><Trash2 size={16} /> Clear cart</button>
          </div>
        </section>

        <aside className="card summary">
          <h2>Order summary</h2>
          <div className="checkout-address">
            <div className="checkout-address-heading">
              <h3><MapPin size={17} /> Delivery address</h3>
              <Link to="/addresses">Manage</Link>
            </div>
            {addressesLoading ? (
              <p className="checkout-address-status"><Loader2 size={16} className="spin" /> Loading addresses…</p>
            ) : addressError ? (
              <p className="checkout-address-error" role="alert">{addressError}</p>
            ) : addresses.length === 0 ? (
              <p className="checkout-address-status">Add an address to continue.</p>
            ) : (
              <>
                <label className="sr-only" htmlFor="checkout-address-select">Choose a delivery address</label>
                <select id="checkout-address-select" value={selectedAddress ? selectedAddressId : ''} onChange={chooseAddress}>
                  <option value="">Choose a saved address</option>
                  {addresses.map((address) => (
                    <option key={address.id} value={address.id}>
                      {address.fullName} · {address.addressType} · {address.city}
                    </option>
                  ))}
                </select>
                {selectedAddress && (
                  <p className="checkout-address-selected">
                    <strong>{selectedAddress.fullName}</strong><br />
                    {selectedAddress.houseNumber}, {selectedAddress.street}, {selectedAddress.city} {selectedAddress.pincode}
                  </p>
                )}
              </>
            )}
            {!addressesLoading && !addressError && addresses.length === 0 && (
              <Link className="btn btn-secondary btn-sm" to="/addresses"><MapPin size={16} /> Add delivery address</Link>
            )}
          </div>
          <dl>
            <div><dt>Items ({count})</dt><dd>{formatPrice(total)}</dd></div>
            <div className="summary-total"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          <Link to="/checkout" className="btn btn-cta checkout-proceed">Proceed to checkout</Link>
        </aside>
      </div>
    </main>
  );
}
