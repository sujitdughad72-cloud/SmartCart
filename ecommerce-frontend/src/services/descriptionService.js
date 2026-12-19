import api from './api';

export async function generateProductDescription(name, category) {
  const { data } = await api.post('/api/description', null, {
    params: { name, category },
  });
  if (typeof data !== 'string' || !data.trim()) {
    throw new Error('The description service returned an empty or invalid response.');
  }
  return data.trim();
}
