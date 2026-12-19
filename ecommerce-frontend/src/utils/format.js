const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const formatPrice = (value) => inr.format(Number(value) || 0);

// Accepts dd-MM-yyyy, yyyy-MM-dd, ISO strings or timestamps; returns e.g. "14 Mar 2024".
export function formatDate(value) {
  if (!value) return '—';
  let d;
  if (typeof value === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [dd, mm, yyyy] = value.split('-');
    d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  } else {
    d = new Date(value);
  }
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// <input type="date"> gives yyyy-MM-dd; the backend expects dd-MM-yyyy.
export function toBackendDate(isoDate) {
  if (!isoDate) return '';
  const [yyyy, mm, dd] = isoDate.split('-');
  return `${dd}-${mm}-${yyyy}`;
}

export function toDateInputValue(value) {
  if (!value) return '';
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [day, month, year] = value.split('-');
    return `${year}-${month}-${day}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const isInStock = (p) => Boolean(p?.productAvailable) && (p?.stockQuantity ?? 1) > 0;

export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response) {
    const d = err.response.data;
    if (typeof d === 'string' && d.trim() && d.length < 200) return d;
    if (d?.message) return d.message;
    if (err.response.status === 401) return 'Your session has expired. Sign in again.';
    if (err.response.status === 403) return 'You do not have permission to perform this action.';
    if (err.response.status === 404) return 'The requested resource could not be found.';
    if (err.response.status >= 500) return 'The server encountered an error. Please try again later.';
    return `${fallback} (server responded ${err.response.status})`;
  }
  if (err?.request) return 'Cannot reach the server. Check that the backend is running on port 8081.';
  return fallback;
}

export function orderErrorMessage(err, fallback) {
  const responseData = err?.response?.data;
  const serverMessage = typeof responseData === 'string'
    ? (/^conflict$/i.test(responseData.trim()) ? '' : responseData.trim())
    : responseData?.message || responseData?.detail
      || (responseData?.error && !/^conflict$/i.test(responseData.error) ? responseData.error : '');
  if (serverMessage) return serverMessage;
  if (err?.response?.status === 409) {
    return 'The order or inventory changed before this request completed. Refresh and try again.';
  }
  return errorMessage(err, fallback);
}

export function formatOrderDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
