import api from './api';
import { WISHLIST_ENDPOINTS as E } from '../config';

export const getWishlist = async () => (await api.get(E.list)).data;

export const addWishlistItem = (productId) => api.post(E.add(productId));

export const removeWishlistItem = (id) => api.delete(E.remove(id));

export const clearWishlist = () => api.delete(E.clear);
