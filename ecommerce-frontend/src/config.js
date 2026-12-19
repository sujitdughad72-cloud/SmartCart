// Central configuration. Override the backend URL with VITE_API_BASE_URL in a .env file.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081';

export const PRODUCT_ENDPOINTS = {
  list: '/api/products',
  detail: (id) => `/api/product/${id}`,
  image: (id) => `/api/product/${id}/image`,
  create: '/api/product',
  update: (id) => `/api/update/${id}`,
  delete: (id) => `/api/delete/${id}`,
};

export const ADMIN_ENDPOINTS = {
  dashboard: '/api/admin/dashboard',
};

export const CART_ENDPOINTS = {
  list: { method: 'get', url: '/api/cart' },
  add: { method: 'post', url: (productId) => `/api/cart/add/${productId}` },
  update: { method: 'put', url: (id) => `/api/cart/${id}` },
  remove: { method: 'delete', url: (id) => `/api/cart/remove/${id}` },
    clear: { method: 'delete', url: '/api/cart/delete' },
};

export const WISHLIST_ENDPOINTS = {
    list: '/api/wishlist',
    add: (productId) => `/api/wishlist/add/${productId}`,
    remove: (id) => `/api/wishlist/remove/${id}`,
    clear: '/api/wishlist/delete',
};

export const ADDRESS_ENDPOINTS = {
    list: '/api/address',
    add: '/api/address/add',
    update: (id) => `/api/address/update/${id}`,
    delete: (id) => `/api/address/delete/${id}`,
};

export const CHECKOUT_ENDPOINTS = {
    placeOrder: (addressId) => `/api/checkout/${addressId}`,
};

export const AUTH_ENDPOINTS = {
    login: '/api/auth/login',
    register: '/api/auth/register',
    me: '/api/auth/me',
    googleStart: '/oauth2/authorization/google',
    googleCsrf: '/oauth2/csrf',
    googleExchange: '/oauth2/exchange',
};

export const ORDER_ENDPOINTS = {
    place: '/api/orders/place',
    list: '/api/orders',
    detail: (id) => `/api/orders/${id}`,
    items: (id) => `/api/orders/${id}/items`,
    cancel: (id) => `/api/orders/${id}/cancel`,
    delete: (id) => `/api/orders/${id}`,
};
