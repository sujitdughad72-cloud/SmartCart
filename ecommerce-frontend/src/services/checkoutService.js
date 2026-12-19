import api from './api';
import { CHECKOUT_ENDPOINTS } from '../config';

export async function placeOrder(addressId) {
  const { data } = await api.post(CHECKOUT_ENDPOINTS.placeOrder(addressId));
  return data;
}
