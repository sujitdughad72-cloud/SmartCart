import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  AlertTriangle, BarChart3, Boxes, ChevronLeft, ChevronRight,
  CircleHelp, LayoutDashboard, Loader2, Menu, Moon, Package, PackageCheck,
  PackagePlus, PackageX, PanelLeftClose, PanelLeftOpen, Pencil, RefreshCw,
  Search, Settings, ShoppingBag, Store, Sun, Trash2, UsersRound, X,
} from 'lucide-react';
import {
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip,
} from 'recharts';
import AddProduct from './AddProduct';
import AdminProductEditModal from './AdminProductEditModal';
import AdminOrders from './AdminOrders';
import ProductImage from '../components/ProductImage';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { getAdminDashboard } from '../services/adminService';
import {
  deleteProduct, getProduct, getProducts, PRODUCTS_CHANGED_EVENT, updateProduct,
} from '../services/productService';
import {
  errorMessage, formatPrice, toBackendDate, toDateInputValue,
} from '../utils/format';
import './AdminDashboard.css';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { key: 'products', label: 'Products', to: '/admin/products', icon: Package },
  { key: 'add-product', label: 'Add Product', to: '/admin/add-product', icon: PackagePlus },
  { key: 'inventory', label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { key: 'orders', label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
  { key: 'customers', label: 'Customers', to: '/admin/customers', icon: UsersRound, upcoming: true },
  { key: 'analytics', label: 'Sales Analytics', to: '/admin/analytics', icon: BarChart3, upcoming: true },
  { key: 'settings', label: 'Settings', to: '/admin/settings', icon: Settings },
];

const CHART_COLORS = ['#ff9900', '#0a8f78', '#4b7bec', '#8e63ce', '#dc6a75', '#62a9a1', '#dcaa46'];
const PAGE_SIZE = 8;
const numberFormat = new Intl.NumberFormat('en-IN');
const PAGE_DESCRIPTIONS = {
  dashboard: 'A live overview of your product catalogue and inventory.',
  products: 'Search, organize, and update your product catalogue.',
  'add-product': 'Create a new catalogue listing and inventory record.',
  inventory: 'Review stock levels and keep quantities up to date.',
  orders: 'Review customer orders and permanently delete cancelled orders. Status updates are not exposed by the backend.',
  customers: 'Customer management will be available when its backend API is ready.',
  analytics: 'Sales reporting will be available when its backend API is ready.',
  settings: 'Personalize the appearance of your admin workspace.',
};

function stockState(product) {
  const quantity = Number(product.stockQuantity) || 0;
  if (quantity <= 0) return { label: 'Out of stock', className: 'out' };
  if (quantity <= 5) return { label: 'Low stock', className: 'low' };
  if (product.productAvailable) return { label: 'Available', className: 'available' };
  return { label: 'Unavailable', className: 'unavailable' };
}

function toProductPayload(product, stockQuantity = product.stockQuantity) {
  return {
    name: product.name || '',
    description: product.description || '',
    brand: product.brand || '',
    price: Number(product.price) || 0,
    category: product.category || '',
    releaseDate: toBackendDate(toDateInputValue(product.releaseDate)),
    productAvailable: Boolean(product.productAvailable),
    stockQuantity: Number(stockQuantity) || 0,
  };
}

function deleteErrorMessage(error, productName) {
  const responseData = error?.response?.data;
  const serverMessage = typeof responseData === 'string'
    ? responseData
    : responseData?.message || responseData?.error || responseData?.detail || '';
  const indicatesConstraint = /foreign.?key|constraint|integrity|referenc|data integrity/i.test(String(serverMessage));
  if (error?.response?.status === 409 || indicatesConstraint) {
    return `Cannot delete "${productName}" because it is referenced by related order, cart, or wishlist records.`;
  }
  return errorMessage(error, 'Could not delete this product.');
}

function MetricCard({ title, value, icon: Icon, tone }) {
  return (
    <article className={`admin-metric-card card tone-${tone}`}>
      <div className="admin-metric-icon"><Icon size={20} /></div>
      <div className="admin-metric-copy">
        <p>{title}</p>
        <strong>{value == null ? '—' : numberFormat.format(Number(value))}</strong>
      </div>
    </article>
  );
}

function LoadingRows({ count = 5 }) {
  return Array.from({ length: count }, (_, index) => (
    <div className="admin-table-skeleton" key={index} aria-hidden="true">
      <span className="skeleton" /><span className="skeleton" /><span className="skeleton" /><span className="skeleton" />
    </div>
  ));
}

export default function AdminDashboard() {
  const location = useLocation();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [productsError, setProductsError] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const deletionInFlight = useRef(false);
  const [stockDrafts, setStockDrafts] = useState({});
  const [savingStockId, setSavingStockId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sort, setSort] = useState('name-asc');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async (showNotifications = false) => {
    setRefreshing(true);
    const [dashboardResult, productsResult] = await Promise.allSettled([
      getAdminDashboard(),
      getProducts(),
    ]);

    if (dashboardResult.status === 'fulfilled') {
      setDashboard(dashboardResult.value);
      setDashboardError('');
    } else {
      const message = errorMessage(dashboardResult.reason, 'Dashboard statistics could not be loaded.');
      setDashboardError(message);
      if (showNotifications) toast.error(message);
    }

    if (productsResult.status === 'fulfilled') {
      setProducts(Array.isArray(productsResult.value) ? productsResult.value : []);
      setProductsError('');
    } else {
      const message = errorMessage(productsResult.reason, 'Products could not be loaded.');
      setProductsError(message);
      if (showNotifications) toast.error(message);
    }

    setLoading(false);
    setRefreshing(false);
  }, [toast]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const refresh = () => loadData(true);
    window.addEventListener(PRODUCTS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(PRODUCTS_CHANGED_EVENT, refresh);
  }, [loadData]);

  const sectionKey = location.pathname.replace(/^\/admin\/?/, '').split('/')[0] || 'dashboard';
  const currentNav = NAV_ITEMS.find((item) => item.key === sectionKey) || NAV_ITEMS[0];
  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [products],
  );
  const categoryDistribution = useMemo(() => {
    const counts = new Map();
    products.forEach((product) => {
      const category = product.category?.trim() || 'Uncategorized';
      counts.set(category, (counts.get(category) || 0) + 1);
    });
    return [...counts.entries()].map(([name, value]) => ({ name, value }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesQuery = !query || [
        product.name, product.brand, product.category, String(product.id),
      ].some((value) => String(value || '').toLowerCase().includes(query));
      const matchesCategory = !categoryFilter || product.category === categoryFilter;
      const matchesAvailability = availabilityFilter === 'all'
        || (availabilityFilter === 'available' && product.productAvailable)
        || (availabilityFilter === 'unavailable' && !product.productAvailable);
      return matchesQuery && matchesCategory && matchesAvailability;
    });
    const sorters = {
      'name-asc': (a, b) => (a.name || '').localeCompare(b.name || ''),
      'name-desc': (a, b) => (b.name || '').localeCompare(a.name || ''),
      'price-asc': (a, b) => Number(a.price) - Number(b.price),
      'price-desc': (a, b) => Number(b.price) - Number(a.price),
      'stock-asc': (a, b) => Number(a.stockQuantity) - Number(b.stockQuantity),
      'stock-desc': (a, b) => Number(b.stockQuantity) - Number(a.stockQuantity),
    };
    return filtered.sort(sorters[sort] || sorters['name-asc']);
  }, [products, search, categoryFilter, availabilityFilter, sort]);

  useEffect(() => { setPage(1); }, [search, categoryFilter, availabilityFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const shownProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const inventoryUnits = products.reduce((sum, product) => sum + (Number(product.stockQuantity) || 0), 0);
  const lowStockProducts = products
    .filter((product) => Number(product.stockQuantity) > 0 && Number(product.stockQuantity) <= 5)
    .sort((a, b) => Number(a.stockQuantity) - Number(b.stockQuantity));
  const zeroStockProducts = products.filter((product) => Number(product.stockQuantity) <= 0);
  const alerts = [...zeroStockProducts, ...lowStockProducts].slice(0, 6);

  const openEdit = async (product) => {
    setLoadingEditId(product.id);
    try {
      setEditingProduct(await getProduct(product.id));
    } catch (error) {
      toast.error(errorMessage(error, 'Could not load product details.'));
    } finally {
      setLoadingEditId(null);
    }
  };

  const confirmRemove = async () => {
    if (!pendingDelete || deletionInFlight.current) return;
    deletionInFlight.current = true;
    setDeleting(true);
    try {
      await deleteProduct(pendingDelete.id);
      toast.success(`${pendingDelete.name} deleted successfully`);
      setPendingDelete(null);
    } catch (error) {
      toast.error(deleteErrorMessage(error, pendingDelete.name));
    } finally {
      deletionInFlight.current = false;
      setDeleting(false);
    }
  };

  const saveStock = async (product) => {
    const rawValue = stockDrafts[product.id] ?? product.stockQuantity ?? 0;
    const quantity = Number(rawValue);
    if (!Number.isInteger(quantity) || quantity < 0) {
      toast.error('Enter a whole number of 0 or more.');
      return;
    }
    setSavingStockId(product.id);
    try {
      await updateProduct(product.id, toProductPayload(product, quantity));
      toast.success(`Stock updated for ${product.name}`);
      setStockDrafts((current) => ({ ...current, [product.id]: quantity }));
    } catch (error) {
      toast.error(errorMessage(error, 'Could not update product stock.'));
    } finally {
      setSavingStockId(null);
    }
  };

  const renderDashboard = () => {
    const metrics = [
      { title: 'Total products', value: dashboard?.totalProducts, icon: Package, tone: 'blue' },
      { title: 'Total orders', value: dashboard?.totalOrders, icon: ShoppingBag, tone: 'purple' },
      { title: 'Available products', value: dashboard?.availableProducts, icon: PackageCheck, tone: 'green' },
      { title: 'Out of stock', value: dashboard?.outOfStock, icon: PackageX, tone: 'red' },
      { title: 'Low stock', value: dashboard?.lowStock, icon: AlertTriangle, tone: 'orange' },
    ];
    return (
      <>
        {dashboardError && <div className="admin-alert error" role="alert"><CircleHelp size={18} /> {dashboardError}</div>}
        {productsError && <div className="admin-alert error" role="alert"><CircleHelp size={18} /> {productsError}</div>}
        <div className="admin-metrics-grid">
          {loading && !dashboard
            ? metrics.map((metric) => <div className="admin-metric-skeleton card skeleton" key={metric.title} />)
            : metrics.map((metric) => <MetricCard key={metric.title} {...metric} />)}
        </div>

        <div className="admin-overview-grid">
          <section className="admin-panel card">
            <div className="admin-panel-heading">
              <div><h2>Product categories</h2><p>Current catalogue distribution</p></div>
              <span className="admin-heading-icon"><BarChart3 size={18} /></span>
            </div>
            {loading && !products.length ? <div className="admin-chart-skeleton skeleton" /> : categoryDistribution.length ? (
              <div className="admin-chart-wrap">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={categoryDistribution} dataKey="value" nameKey="name" innerRadius={66} outerRadius={104} paddingAngle={3}>
                      {categoryDistribution.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [value, 'Products']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="admin-chart-legend">
                  {categoryDistribution.map((item, index) => (
                    <div className="admin-legend-item" key={item.name}>
                      <span style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                      <span>{item.name}</span><strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : <p className="admin-empty-note">No products available for a category breakdown.</p>}
          </section>

          <section className="admin-panel card">
            <div className="admin-panel-heading">
              <div><h2>Inventory overview</h2><p>Stock levels across the catalogue</p></div>
              <span className="admin-heading-icon"><Boxes size={18} /></span>
            </div>
            {loading && !products.length ? <div className="admin-inventory-skeleton skeleton" /> : (
              <>
                <div className="admin-inventory-total">
                  <span>Total units in stock</span>
                  <strong>{numberFormat.format(inventoryUnits)}</strong>
                </div>
                <div className="admin-inventory-breakdown">
                  <div><span className="status-dot available" /><span>Available</span><strong>{dashboard?.availableProducts ?? '—'}</strong></div>
                  <div><span className="status-dot low" /><span>Low stock</span><strong>{dashboard?.lowStock ?? '—'}</strong></div>
                  <div><span className="status-dot out" /><span>Out of stock</span><strong>{dashboard?.outOfStock ?? '—'}</strong></div>
                </div>
                <Link to="/admin/inventory" className="admin-inline-link">Manage inventory <ChevronRight size={16} /></Link>
              </>
            )}
          </section>
        </div>

        <section className="admin-panel card admin-alerts-panel">
          <div className="admin-panel-heading">
            <div><h2>Low-stock alerts</h2><p>Products that need an inventory check</p></div>
            <Link to="/admin/inventory" className="admin-inline-link">View inventory <ChevronRight size={16} /></Link>
          </div>
          {loading && !products.length ? <LoadingRows count={4} /> : alerts.length ? (
            <div className="admin-alert-list">
              {alerts.map((product) => {
                const status = stockState(product);
                return (
                  <div className="admin-alert-row" key={product.id}>
                    <ProductImage productId={product.id} alt="" className="admin-alert-image" />
                    <div className="admin-alert-product"><strong>{product.name}</strong><span>{product.brand || 'No brand'} · #{product.id}</span></div>
                    <span className={`admin-status ${status.className}`}>{status.label}</span>
                    <strong className="admin-alert-quantity">{Number(product.stockQuantity) || 0} left</strong>
                  </div>
                );
              })}
            </div>
          ) : <p className="admin-empty-note">No low-stock or out-of-stock products at the moment.</p>}
        </section>
      </>
    );
  };

  const renderProducts = () => (
    <>
      {productsError && <div className="admin-alert error" role="alert"><CircleHelp size={18} /> {productsError}</div>}
      <section className="admin-panel card admin-products-panel">
        <div className="admin-table-toolbar">
          <label className="admin-search">
            <Search size={18} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, brand, category or ID" aria-label="Search products" />
          </label>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} aria-label="Filter by availability">
            <option value="all">Any availability</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
            <option value="price-asc">Price low–high</option>
            <option value="price-desc">Price high–low</option>
            <option value="stock-asc">Stock low–high</option>
            <option value="stock-desc">Stock high–low</option>
          </select>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead><tr>
              <th>Product</th><th>ID</th><th>Category</th><th>Price</th><th>Stock</th><th>Availability</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {loading && !products.length ? (
                <tr><td colSpan="7"><LoadingRows /></td></tr>
              ) : shownProducts.length ? shownProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="admin-product-cell">
                      <ProductImage productId={product.id} alt="" className="admin-product-image" />
                      <div><strong>{product.name}</strong><span>{product.brand || 'No brand'}</span></div>
                    </div>
                  </td>
                  <td className="admin-id">#{product.id}</td>
                  <td>{product.category || 'Uncategorized'}</td>
                  <td className="admin-price">{formatPrice(product.price)}</td>
                  <td>{Number(product.stockQuantity) || 0}</td>
                  <td><span className={`admin-status ${product.productAvailable ? 'available' : 'unavailable'}`}>{product.productAvailable ? 'Available' : 'Unavailable'}</span></td>
                  <td>
                    <div className="admin-row-actions">
                      <button className="admin-action-button edit" onClick={() => openEdit(product)} disabled={loadingEditId === product.id} aria-label={`Edit ${product.name}`} title="Edit product">
                        {loadingEditId === product.id ? <Loader2 size={16} className="spin" /> : <Pencil size={16} />}<span>Edit</span>
                      </button>
                      <button className="admin-action-button danger" onClick={() => setPendingDelete(product)} aria-label={`Delete ${product.name}`} title="Delete product">
                        <Trash2 size={16} /><span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="7" className="admin-table-empty">{productsError ? 'Product list is unavailable.' : 'No products match these filters.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="admin-pagination">
          <span>{filteredProducts.length ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filteredProducts.length)} of ${filteredProducts.length}` : 'No products'}</span>
          <div>
            <button className="admin-icon-button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Previous page"><ChevronLeft size={18} /></button>
            <span>Page {page} of {pageCount}</span>
            <button className="admin-icon-button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} aria-label="Next page"><ChevronRight size={18} /></button>
          </div>
        </div>
      </section>
    </>
  );

  const renderInventory = () => (
    <>
      {productsError && <div className="admin-alert error" role="alert"><CircleHelp size={18} /> {productsError}</div>}
      <section className="admin-panel card admin-products-panel">
        <div className="admin-panel-heading inventory-heading">
          <div><h2>Stock levels</h2><p>Adjust quantities and review availability status</p></div>
          <div className="admin-units-total"><span>Total units</span><strong>{numberFormat.format(inventoryUnits)}</strong></div>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table admin-inventory-table">
            <thead><tr><th>Product</th><th>Category</th><th>Stock quantity</th><th>Status</th><th>Update</th></tr></thead>
            <tbody>
              {loading && !products.length ? (
                <tr><td colSpan="5"><LoadingRows /></td></tr>
              ) : products.length ? products.map((product) => {
                const status = stockState(product);
                return (
                  <tr key={product.id}>
                    <td><div className="admin-product-cell"><ProductImage productId={product.id} alt="" className="admin-product-image" /><div><strong>{product.name}</strong><span>{product.brand || `Product #${product.id}`}</span></div></div></td>
                    <td>{product.category || 'Uncategorized'}</td>
                    <td><input className="admin-stock-input" type="number" min="0" step="1" value={stockDrafts[product.id] ?? product.stockQuantity ?? 0} onChange={(event) => setStockDrafts((current) => ({ ...current, [product.id]: event.target.value }))} aria-label={`Stock quantity for ${product.name}`} /></td>
                    <td><span className={`admin-status ${status.className}`}>{status.label}</span></td>
                    <td><button className="btn btn-secondary btn-sm admin-stock-save" onClick={() => saveStock(product)} disabled={savingStockId === product.id}>
                      {savingStockId === product.id ? <><Loader2 size={15} className="spin" /> Saving</> : 'Save stock'}
                    </button></td>
                  </tr>
                );
              }) : <tr><td colSpan="5" className="admin-table-empty">No products found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );

  const renderUpcoming = () => {
    const UpcomingIcon = currentNav.icon;
    const upcomingTitles = {
      orders: 'Order management',
      customers: 'Customer directory',
      analytics: 'Sales analytics',
    };
    return (
      <section className="admin-upcoming card">
        <span className="admin-upcoming-icon"><UpcomingIcon size={26} /></span>
        <span className="admin-status upcoming">Upcoming</span>
        <h2>{upcomingTitles[sectionKey]}</h2>
        <p>This section will be available when the backend provides the required {sectionKey === 'analytics' ? 'sales analytics' : sectionKey} API. No placeholder orders, customer records, or revenue figures are shown.</p>
      </section>
    );
  };

  return (
    <div className={`admin-layout ${sidebarCollapsed ? 'is-collapsed' : ''} ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
      {mobileSidebarOpen && <button className="admin-sidebar-overlay" onClick={() => setMobileSidebarOpen(false)} aria-label="Close navigation" />}
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div className="admin-sidebar-brand">
          <Link to="/admin" className="admin-brand-mark"><span>SC</span><span className="admin-brand-name">SmartCart<span>admin</span></span></Link>
          <button className="admin-collapse-button" onClick={() => setSidebarCollapsed((current) => !current)} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        </div>
        <p className="admin-nav-caption">Workspace</p>
        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.key} to={item.to} end={item.end} title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''} ${item.upcoming ? 'is-upcoming' : ''}`}
                onClick={() => setMobileSidebarOpen(false)}>
                <Icon size={19} /><span className="admin-nav-label">{item.label}</span>
                {item.upcoming && <span className="admin-nav-upcoming">Soon</span>}
              </NavLink>
            );
          })}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/" className="admin-nav-link admin-store-link" title={sidebarCollapsed ? 'Back to Store' : undefined} onClick={() => setMobileSidebarOpen(false)}>
            <Store size={19} /><span className="admin-nav-label">Back to Store</span>
          </Link>
          <div className="admin-user-chip"><span className="admin-avatar">SC</span><span className="admin-user-copy"><strong>SmartCart Admin</strong><small>Store management</small></span></div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-mobile-menu admin-icon-button" onClick={() => setMobileSidebarOpen((current) => !current)} aria-label={mobileSidebarOpen ? 'Close navigation' : 'Open navigation'}>
            {mobileSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="admin-breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{currentNav.label}</strong></div>
          <div className="admin-topbar-actions">
            <button className="admin-icon-button" onClick={() => loadData(true)} disabled={refreshing} aria-label="Refresh dashboard" title="Refresh data">
              <RefreshCw size={18} className={refreshing ? 'admin-refreshing' : ''} />
            </button>
            <button className="admin-icon-button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title="Toggle theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link to="/" className="admin-top-store-link"><Store size={17} /><span>View store</span></Link>
          </div>
        </header>

        <main className="admin-content">
          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">SmartCart · Admin</p>
              <h1>{sectionKey === 'analytics' ? 'Sales Analytics' : currentNav.label}</h1>
              <p>{sectionKey === 'orders' ? 'Review customer orders and manage cancelled orders.' : PAGE_DESCRIPTIONS[sectionKey] || 'Manage your store catalogue and inventory.'}</p>
            </div>
            {sectionKey === 'dashboard' && <Link to="/admin/add-product" className="btn btn-cta"><PackagePlus size={17} /> Add product</Link>}
            {sectionKey === 'products' && <Link to="/admin/add-product" className="btn btn-cta"><PackagePlus size={17} /> Add product</Link>}
            {sectionKey === 'dashboard' && dashboard && <span className="admin-live-indicator"><span /> Live data</span>}
          </div>

          {sectionKey === 'dashboard' && renderDashboard()}
          {sectionKey === 'products' && renderProducts()}
          {sectionKey === 'inventory' && renderInventory()}
          {sectionKey === 'add-product' && <div className="admin-add-product"><AddProduct /></div>}
          {sectionKey === 'orders' && <AdminOrders />}
          {['customers', 'analytics'].includes(sectionKey) && renderUpcoming()}
          {sectionKey === 'settings' && (
            <section className="admin-panel card admin-settings-panel">
              <div className="admin-panel-heading"><div><h2>Appearance</h2><p>Personalize your admin workspace</p></div><span className="admin-heading-icon">{theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}</span></div>
              <div className="admin-setting-row"><div><strong>Color theme</strong><span>Choose light or dark appearance</span></div><button className="btn btn-secondary" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</button></div>
            </section>
          )}

          {sectionKey !== 'dashboard' && sectionKey !== 'products' && sectionKey !== 'inventory' && sectionKey !== 'add-product' && sectionKey !== 'orders' && sectionKey !== 'customers' && sectionKey !== 'analytics' && sectionKey !== 'settings' && (
            <section className="admin-panel card admin-not-found"><h2>Section not found</h2><p>Choose a section from the admin navigation.</p><Link to="/admin" className="btn btn-secondary">Go to dashboard</Link></section>
          )}
        </main>
      </div>

      {editingProduct && <AdminProductEditModal product={editingProduct} onClose={() => setEditingProduct(null)} />}

      {pendingDelete && (
        <div className="admin-modal-backdrop">
          <section className="admin-confirm-dialog card" role="alertdialog" aria-modal="true" aria-labelledby="delete-product-title">
            <span className="admin-delete-icon"><Trash2 size={22} /></span>
            <h2 id="delete-product-title">Delete product?</h2>
            <p><strong>{pendingDelete.name}</strong> will be permanently removed from the catalogue. This action cannot be undone.</p>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setPendingDelete(null)} disabled={deleting}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmRemove} disabled={deleting}>
                {deleting ? <><Loader2 size={16} className="spin" /> Deleting…</> : <><Trash2 size={16} /> Delete product</>}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
