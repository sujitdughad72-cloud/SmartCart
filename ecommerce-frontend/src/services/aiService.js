import api from './api';
import { getProduct } from './productService';

export async function getAiSearchProducts(query) {
  const { data } = await api.get('/api/ai/search', { params: { query } });
  if (!Array.isArray(data)) throw new Error('The AI search response was not a product list.');

  const productIds = [];
  const seenIds = new Set();
  for (const document of data) {
    const id = document?.metadata?.productId;
    if (id == null || seenIds.has(String(id))) continue;
    seenIds.add(String(id));
    productIds.push(id);
  }

  return Promise.all(productIds.map((id) => getProduct(id)));
}

export async function getRecommendations(productId) {
  const { data } = await api.get(`/api/ai/recommend/${productId}`);
  if (!Array.isArray(data)) throw new Error('The recommendations response was not a product list.');
  return data;
}

export async function sendAiMessage(message, conversationId) {
  const { data } = await api.get('/api/ai/chat', {
    params: { message, conversationId },
  });
  if (typeof data !== 'string') throw new Error('The assistant response was not plain text.');
  return data;
}
