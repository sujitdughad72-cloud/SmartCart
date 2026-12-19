import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import ManageAddresses from './pages/ManageAddresses';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import Orders from './pages/Orders';
import NotFound from './pages/NotFound';
import ShoppingAssistant from './components/ShoppingAssistant';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import OAuth2Callback from './pages/OAuth2Callback';
import { useAuth } from './context/AuthContext';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  const { user } = useAuth();

  return (
    <div className="app">
      <ScrollToTop />
      {!isAdmin && <Navbar />}
      <div className="app-body">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/oauth2/callback" element={<OAuth2Callback />} />
          <Route path="/add-product" element={<Navigate to="/admin/add-product" replace />} />
          <Route path="/admin/*" element={
            <ProtectedRoute adminOnly>
              <Suspense fallback={<main className="container section"><div className="card skeleton" style={{ minHeight: 420 }} /></main>}>
                <AdminDashboard />
              </Suspense>
            </ProtectedRoute>
          } />
          <Route path="/cart" element={<ProtectedRoute customerOnly><Cart /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute customerOnly><Wishlist /></ProtectedRoute>} />
          <Route path="/addresses" element={<ProtectedRoute customerOnly><ManageAddresses /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute customerOnly><Checkout /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute customerOnly><Orders /></ProtectedRoute>} />
          <Route path="/orders/:orderId" element={<ProtectedRoute customerOnly><Orders /></ProtectedRoute>} />
          <Route path="/order-confirmation/:orderId" element={<ProtectedRoute customerOnly><OrderConfirmation /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {!isAdmin && <Footer />}
      {user && <ShoppingAssistant />}
    </div>
  );
}
