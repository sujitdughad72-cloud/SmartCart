import api from './api';
import { API_BASE_URL, PRODUCT_ENDPOINTS as E } from '../config';

export const PRODUCT_UPDATED_EVENT = 'product-updated';
export const PRODUCT_IMAGE_UPDATED_EVENT = 'product-image-updated';
export const PRODUCTS_CHANGED_EVENT = 'products-changed';

const imageVersions = new Map();

export const getProducts = async () => (await api.get(E.list)).data;

export const getProduct = async (id) => (await api.get(E.detail(id))).data;

export const productImageUrl = (id) => {
  const imageUrl = `${API_BASE_URL}${E.image(id)}`;
  const version = imageVersions.get(String(id));
  return version ? `${imageUrl}?v=${version}` : imageUrl;
};

/** product: plain object (releaseDate already dd-MM-yyyy). imageFile: File. */
export async function addProduct(product, imageFile) {
  const form = new FormData();
  form.append('product', new Blob([JSON.stringify(product)], { type: 'application/json' }));
  form.append('imageFile', imageFile);
  // Do not set Content-Type manually: the browser adds the multipart boundary.
  const addedProduct = (await api.post(E.create, form)).data;
  window.dispatchEvent(new CustomEvent(PRODUCTS_CHANGED_EVENT));
  return addedProduct;
}

export async function updateProduct(id, product, imageFile) {
  const form = new FormData();
  form.append('product', new Blob([JSON.stringify(product)], { type: 'application/json' }));
  if (imageFile) form.append('imageFile', imageFile);

  const updatedProduct = (await api.put(E.update(id), form)).data;
  if (imageFile) {
    const key = String(id);
    imageVersions.set(key, Math.max(Date.now(), (imageVersions.get(key) || 0) + 1));
    window.dispatchEvent(new CustomEvent(PRODUCT_IMAGE_UPDATED_EVENT, {
      detail: { productId: String(id) },
    }));
  }
  window.dispatchEvent(new CustomEvent(PRODUCT_UPDATED_EVENT, { detail: updatedProduct }));
  window.dispatchEvent(new CustomEvent(PRODUCTS_CHANGED_EVENT));
  return updatedProduct;
}

export async function deleteProduct(id) {
  const response = await api.delete(E.delete(id));
  window.dispatchEvent(new CustomEvent(PRODUCTS_CHANGED_EVENT));
  return response;
}
