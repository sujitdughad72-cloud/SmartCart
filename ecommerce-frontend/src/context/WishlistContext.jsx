import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as wishlistApi from '../services/wishlistService';
import { addCartItem } from '../services/cartService';
import { useCart } from './CartContext';
import { useToast } from './ToastContext';
import { errorMessage } from '../utils/format';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const toast = useToast();
  const { user } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;
  const cart = useCart();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(() => new Set());
  const busyRef = useRef(new Set());

  const markBusy = useCallback((key, active) => {
    if (active) busyRef.current.add(key);
    else busyRef.current.delete(key);
    setBusy(new Set(busyRef.current));
  }, []);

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
      const data = await wishlistApi.getWishlist();
      if (!Array.isArray(data)) throw new Error('The wishlist response was not a list.');
      if (data.some((item) => item?.id == null || item.product?.id == null)) {
        throw new Error('The wishlist response contains an invalid item.');
      }
      if (userRef.current?.username === requestedUsername) {
        setItems(data);
        setLoadError('');
      }
    } catch (err) {
      if (userRef.current?.username === requestedUsername) {
        setLoadError(errorMessage(err, 'Could not load your wishlist.'));
      }
    } finally {
      if (userRef.current?.username === requestedUsername) setLoading(false);
    }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const isSaved = useCallback((productId) =>
    items.some((item) => String(item.product?.id) === String(productId)), [items]);

  const toggle = useCallback(async (product) => {
    const key = `product-${product.id}`;
    if (busyRef.current.has(key)) return false;
    const savedItem = items.find((item) => String(item.product?.id) === String(product.id));
    markBusy(key, true);
    try {
      if (savedItem) {
        await wishlistApi.removeWishlistItem(savedItem.id);
        setItems((current) => current.filter((item) => String(item.id) !== String(savedItem.id)));
        toast.success(`${product.name} removed from wishlist`);
      } else {
        await wishlistApi.addWishlistItem(product.id);
        await refresh();
        toast.success(`${product.name} added to wishlist`);
      }
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'Could not update your wishlist.'));
      return false;
    } finally {
      markBusy(key, false);
    }
  }, [items, markBusy, refresh, toast]);

  const remove = useCallback(async (item) => {
    const key = `item-${item.id}`;
    if (busyRef.current.has(key)) return false;
    markBusy(key, true);
    try {
      await wishlistApi.removeWishlistItem(item.id);
      setItems((current) => current.filter((entry) => String(entry.id) !== String(item.id)));
      toast.success(`${item.product?.name || 'Item'} removed from wishlist`);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'Could not remove this wishlist item.'));
      return false;
    } finally {
      markBusy(key, false);
    }
  }, [markBusy, toast]);

  const moveToCart = useCallback(async (item) => {
    const key = `item-${item.id}`;
    if (busyRef.current.has(key)) return false;
    markBusy(key, true);
    try {
      await addCartItem(item.product, 1);
      await cart.refresh();
      await wishlistApi.removeWishlistItem(item.id);
      setItems((current) => current.filter((entry) => String(entry.id) !== String(item.id)));
      toast.success(`${item.product?.name || 'Product'} moved to cart`);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'Could not move this item to the cart.'));
      return false;
    } finally {
      markBusy(key, false);
    }
  }, [cart, markBusy, toast]);

  const clear = useCallback(async () => {
    if (busyRef.current.has('clear')) return false;
    markBusy('clear', true);
    try {
      await wishlistApi.clearWishlist();
      setItems([]);
      toast.success('Wishlist cleared');
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'Could not clear your wishlist.'));
      return false;
    } finally {
      markBusy('clear', false);
    }
  }, [markBusy, toast]);

  const value = useMemo(() => ({
    items,
    count: items.length,
    loading,
    loadError,
    busy,
    isSaved,
    toggle,
    remove,
    moveToCart,
    clear,
    refresh,
  }), [items, loading, loadError, busy, isSaved, toggle, remove, moveToCart, clear, refresh]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
