import api from './api';
import { ORDER_ENDPOINTS as O } from '../config';

export async function getOrders() {
  const { data } = await api.get(O.list);
  if (!Array.isArray(data)) throw new Error('The orders service returned an invalid response.');
  return data;
}

export async function getOrder(id) {
  const { data } = await api.get(O.detail(id));
  return data;
}

export async function getOrderItems(id) {
  const { data } = await api.get(O.items(id));
  if (!Array.isArray(data)) throw new Error('The order items service returned an invalid response.');
  return data;
}

export async function cancelOrder(id) {
  const { data } = await api.put(O.cancel(id));
  return data;
}

export const deleteOrder = (id) => api.delete(O.delete(id));
