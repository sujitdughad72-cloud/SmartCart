import api from './api';
import { CART_ENDPOINTS as C } from '../config';

// CartItem model: id, productId, productName, price, quantity
const normalize = (i) => ({
  id: i.id,
  productId: i.productId,
  productName: i.productName,
  price: Number(i.price) || 0,
  quantity: Number(i.quantity) || 0,
});

export async function getCartItems() {
  const { data } = await api.request({ method: C.list.method, url: C.list.url });
  return (Array.isArray(data) ? data : []).map(normalize);
}

export const addCartItem = (product, quantity = 1) =>
  api.request({
    method: C.add.method,
    url: C.add.url(product.id),
    params: { quantity },
  });

export const updateCartItem = (id, quantity) =>
  api.request({ method: C.update.method, url: C.update.url(id), params: { quantity } });

export const removeCartItem = (id) => api.request({ method: C.remove.method, url: C.remove.url(id) });

export const clearCart = () => api.request({ method: C.clear.method, url: C.clear.url });
