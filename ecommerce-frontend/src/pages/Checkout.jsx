import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness, Check, CreditCard, Home, Loader2, MapPin, Pencil, Plus, ShoppingBag } from 'lucide-react';
import AddressForm, { EMPTY_ADDRESS } from '../components/AddressForm';
import ProductImage from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import * as addressApi from '../services/addressService';
import { ADDRESS_SELECTION_STORAGE_KEY } from '../services/addressService';
import { placeOrder as submitOrder } from '../services/checkoutService';
import { errorMessage, formatPrice, orderErrorMessage } from '../utils/format';

function getStoredAddressId() {
  try {
    return localStorage.getItem(ADDRESS_SELECTION_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function CheckoutAddress({ address, selected, onSelect, onEdit }) {
  const TypeIcon = address.addressType === 'Work' ? BriefcaseBusiness : Home;
  return (
    <article className={`card checkout-address-card ${selected ? 'selected' : ''}`}>
      <label className="checkout-address-choice">
        <input
          type="radio"
          name="deliveryAddress"
          value={address.id}
          checked={selected}
          onChange={() => onSelect(address.id)}
        />
        <span className="checkout-address-content">
          <span className="checkout-address-type"><TypeIcon size={16} /> {address.addressType}</span>
          <strong>{address.fullName}</strong>
          <span>{address.houseNumber}, {address.street}</span>
          {address.landmark && <span>Near {address.landmark}</span>}
          <span>{address.city}, {address.state} {address.pincode}</span>
          <span>Mobile: {address.phoneNumber}</span>
        </span>
      </label>
      <button className="link-btn checkout-address-edit" onClick={() => onEdit(address)} aria-label={`Edit address for ${address.fullName}`}>
        <Pencil size={15} /> Edit
      </button>
    </article>
  );
}

export default function Checkout() {
  const { items, loading: cartLoading, loadError: cartError, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressError, setAddressError] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState(getStoredAddressId);
  const [editorMode, setEditorMode] = useState('closed');
  const [editorAddress, setEditorAddress] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingCart, setRefreshingCart] = useState(true);
  const submittingRef = useRef(false);

  const refreshAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const list = await addressApi.getAddresses();
      setAddresses(list);
      setAddressError('');
      return list;
    } catch (error) {
      const message = errorMessage(error, 'Could not load your saved addresses.');
      setAddressError(message);
      toast.error(message);
      return null;
    } finally {
      setAddressesLoading(false);
    }
  }, [toast]);

  useEffect(() => { refreshAddresses(); }, [refreshAddresses]);

  useEffect(() => {
    let active = true;
    setRefreshingCart(true);
    refresh().finally(() => { if (active) setRefreshingCart(false); });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (!addressesLoading && !addressError && selectedAddressId
      && !addresses.some((address) => String(address.id) === selectedAddressId)) {
      setSelectedAddressId('');
      try { localStorage.removeItem(ADDRESS_SELECTION_STORAGE_KEY); } catch { /* storage is optional */ }
    }
  }, [addresses, addressError, addressesLoading, selectedAddressId]);

  const selectedAddress = addresses.find((address) => String(address.id) === selectedAddressId);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const cartIsLoading = cartLoading || refreshingCart;
  const chooseAddress = (id) => {
    const nextId = String(id);
    setSelectedAddressId(nextId);
    try { localStorage.setItem(ADDRESS_SELECTION_STORAGE_KEY, nextId); } catch { /* storage is optional */ }
  };

  const openAddAddress = () => {
    setEditorAddress(EMPTY_ADDRESS);
    setEditorMode('add');
  };

  const openEditAddress = (address) => {
    setEditorAddress(address);
    setEditorMode('edit');
  };

  const saveAddress = async (payload) => {
    setSavingAddress(true);
    try {
      let savedAddress;
      if (editorMode === 'edit') {
        await addressApi.updateAddress(editorAddress.id, payload);
        toast.success('Address updated.');
      } else {
        const response = await addressApi.addAddress(payload);
        savedAddress = response.data;
        toast.success('Address saved.');
      }
      const latestAddresses = await refreshAddresses();
      if (savedAddress?.id != null && latestAddresses?.some((address) => String(address.id) === String(savedAddress.id))) {
        chooseAddress(savedAddress.id);
      }
      setEditorMode('closed');
    } catch (error) {
      toast.error(errorMessage(error, 'The address could not be saved.'));
    } finally {
      setSavingAddress(false);
    }
  };

  const placeOrder = async () => {
    if (submittingRef.current || cartIsLoading || cartError || items.length === 0 || !selectedAddress) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const order = await submitOrder(selectedAddress.id);
      if (order?.id == null || order?.totalAmount == null) {
        throw new Error('The checkout response did not include an order ID and total amount.');
      }
      await refresh();
      toast.success('Your order has been placed.');
      navigate(`/order-confirmation/${encodeURIComponent(order.id)}`, {
        state: { orderId: order.id, totalAmount: order.totalAmount },
      });
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Your order could not be placed.'));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="container section checkout-page">
      <Link to="/cart" className="back-link"><ArrowLeft size={16} /> Back to cart</Link>
      <h1 className="page-title">Checkout</h1>

      <div className="checkout-layout">
        <div className="checkout-main">
          <section className="card checkout-panel" aria-labelledby="checkout-address-title">
            <div className="checkout-panel-heading">
              <div className="checkout-step"><span>1</span><h2 id="checkout-address-title">Delivery address</h2></div>
              <button className="btn btn-secondary btn-sm checkout-add-address" onClick={openAddAddress} disabled={addressesLoading}>
                <Plus size={16} /> Add address
              </button>
            </div>
            {addressesLoading ? (
              <p className="checkout-loading"><Loader2 size={18} className="spin" /> Loading saved addresses…</p>
            ) : addressError ? (
              <div className="checkout-inline-error" role="alert">
                <p>{addressError}</p>
                <button className="btn btn-secondary" onClick={refreshAddresses}>Try again</button>
              </div>
            ) : addresses.length === 0 ? (
              <p className="checkout-empty-address">No saved addresses. Add one to continue.</p>
            ) : (
              <div className="checkout-address-list">
                {addresses.map((address) => (
                  <CheckoutAddress
                    key={address.id}
                    address={address}
                    selected={String(address.id) === selectedAddressId}
                    onSelect={chooseAddress}
                    onEdit={openEditAddress}
                  />
                ))}
              </div>
            )}
            {editorMode !== 'closed' && (
              <div className="checkout-address-editor">
                <h3>{editorMode === 'edit' ? 'Edit delivery address' : 'Add a delivery address'}</h3>
                <AddressForm
                  key={editorMode === 'edit' ? `edit-${editorAddress.id}` : 'add'}
                  initialAddress={editorAddress}
                  onSubmit={saveAddress}
                  onCancel={() => setEditorMode('closed')}
                  saving={savingAddress}
                  submitLabel={editorMode === 'edit' ? 'Update address' : 'Save address'}
                />
              </div>
            )}
          </section>

          <section className="card checkout-panel" aria-labelledby="checkout-payment-title">
            <div className="checkout-step"><span>2</span><h2 id="checkout-payment-title">Payment method</h2></div>
            <div className="payment-method">
              <span className="payment-icon"><CreditCard size={21} /></span>
              <span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span>
              <Check size={19} className="payment-selected" />
            </div>
          </section>

          <section className="card checkout-panel" aria-labelledby="checkout-items-title">
            <div className="checkout-step"><span>3</span><h2 id="checkout-items-title">Review your items</h2></div>
            {cartError ? (
              <div className="checkout-inline-error" role="alert">
                <p>{cartError}</p>
                <button className="btn btn-secondary" onClick={() => {
                  setRefreshingCart(true);
                  refresh().finally(() => setRefreshingCart(false));
                }}>Try again</button>
              </div>
            ) : cartIsLoading ? (
              <p className="checkout-loading"><Loader2 size={18} className="spin" /> Loading your cart…</p>
            ) : items.length === 0 ? (
              <div className="checkout-empty-cart">
                <ShoppingBag size={25} />
                <p>Your cart is empty.</p>
                <Link to="/">Continue shopping</Link>
              </div>
            ) : (
              <div className="checkout-items">
                {items.map((item) => (
                  <article className="checkout-item" key={item.id}>
                    <Link to={`/product/${item.productId}`} className="checkout-item-image">
                      <ProductImage productId={item.productId} alt={item.productName} />
                    </Link>
                    <div className="checkout-item-info">
                      <h3><Link to={`/product/${item.productId}`}>{item.productName}</Link></h3>
                      <p>Quantity: {item.quantity}</p>
                      <strong>{formatPrice(item.price)} each</strong>
                    </div>
                    <strong className="checkout-item-total">{formatPrice(item.price * item.quantity)}</strong>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="card checkout-summary">
          <h2>Order summary</h2>
          <dl>
            <div><dt>Items ({count})</dt><dd>{formatPrice(total)}</dd></div>
            <div className="summary-total"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          <button
            className="btn btn-cta checkout-place-order"
            onClick={placeOrder}
            disabled={cartIsLoading || Boolean(cartError) || items.length === 0 || !selectedAddress || addressesLoading || Boolean(addressError) || submitting}
          >
            {submitting ? <><Loader2 size={17} className="spin" /> Placing order…</> : 'Place order'}
          </button>
          {!selectedAddress && !addressesLoading && !addressError && addresses.length > 0 && (
            <p className="checkout-order-hint">Select a delivery address to place your order.</p>
          )}
          {addresses.length === 0 && !addressesLoading && !addressError && (
            <p className="checkout-order-hint"><MapPin size={15} /> Add a delivery address to continue.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
