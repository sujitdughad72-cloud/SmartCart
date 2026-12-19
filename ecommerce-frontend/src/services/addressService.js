import api from './api';
import { ADDRESS_ENDPOINTS as A } from '../config';

export const ADDRESS_SELECTION_STORAGE_KEY = 'kart-delivery-address-id';

export async function getAddresses() {
  const { data } = await api.get(A.list);
  if (!Array.isArray(data)) throw new Error('The address service returned an invalid response.');
  return data;
}

export const addAddress = (address) => api.post(A.add, address);
export const updateAddress = (id, address) => api.put(A.update(id), address);
export const deleteAddress = (id) => api.delete(A.delete(id));
