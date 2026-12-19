import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as cartApi from '../services/cartService';
import { useToast } from './ToastContext';
import { errorMessage } from '../utils/format';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const toast = useToast();
  const { user } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(() => new Set()); // product/cart ids with a request in flight

  // The database is the source of truth, so the cart survives page refreshes.
  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setLoadError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    const requestedUsername = user.username;
    try {
      const data = await cartApi.getCartItems();
      if (userRef.current?.username === requestedUsername) {
        setItems(data);
        setLoadError('');
      }
    } catch (err) {
      if (userRef.current?.username === requestedUsername) {
        setLoadError(errorMessage(err, 'Could not load your cart.'));
      }
    } finally {
      if (userRef.current?.username === requestedUsername) setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const withBusy = useCallback(async (key, fn, okMsg) => {
    setBusy((s) => new Set(s).add(key));
    try {
      await fn();
      await refresh();
      if (okMsg) toast.success(okMsg);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    } finally {
      setBusy((s) => { const n = new Set(s); n.delete(key); return n; });
    }
  }, [refresh, toast]);

  const addToCart = useCallback((product) => {
    const existing = items.find((i) => String(i.productId) === String(product.id));
    return withBusy(
      `p${product.id}`,
      () => (existing
        ? cartApi.updateCartItem(existing.id, existing.quantity + 1)
        : cartApi.addCartItem(product, 1)),
      `${product.name} added to cart`,
    );
  }, [items, withBusy]);

  const updateQuantity = useCallback((item, quantity) => {
    if (quantity < 1) return Promise.resolve(false);
    return withBusy(`c${item.id}`, () => cartApi.updateCartItem(item.id, quantity));
  }, [withBusy]);

  const removeItem = useCallback((item) =>
    withBusy(`c${item.id}`, () => cartApi.removeCartItem(item.id), `${item.productName} removed`), [withBusy]);

  const clear = useCallback(() => withBusy('clear', () => cartApi.clearCart(), 'Cart cleared'), [withBusy]);

  const value = useMemo(() => ({
    items,
    loading,
    loadError,
    busy,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    addToCart,
    updateQuantity,
    removeItem,
    clear,
    refresh,
  }), [items, loading, loadError, busy, addToCart, updateQuantity, removeItem, clear, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
